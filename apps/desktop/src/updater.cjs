const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');

/**
 * Parse electron-builder's `latest.yml` metadata without external YAML packages.
 */
function parseLatestYml(ymlText) {
  if (typeof ymlText !== 'string' || !ymlText.trim()) return null;
  const pick = (key) => {
    const match = ymlText.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
    if (!match) return '';
    return match[1].trim().replace(/^['"]|['"]$/g, '');
  };

  const version = pick('version');
  const filePath = pick('path');
  const sha512 = pick('sha512');
  const releaseDate = pick('releaseDate') || null;
  const sizeMatch = ymlText.match(/^\s*size:\s*(\d+)/m);
  const size = sizeMatch ? Number(sizeMatch[1]) : undefined;

  if (!version || !filePath) return null;
  return {
    version: version.replace(/^v/i, ''),
    path: filePath,
    sha512: sha512 || '',
    size: Number.isFinite(size) ? size : undefined,
    releaseDate
  };
}

function compareSemver(a, b) {
  const parseParts = (v) =>
    String(v || '0.0.0')
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .slice(0, 3)
      .map((n) => parseInt(n, 10) || 0);

  const pa = parseParts(a);
  const pb = parseParts(b);
  for (let i = 0; i < 3; i += 1) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

function isNewerVersion(remoteVersion, currentVersion) {
  return compareSemver(remoteVersion, currentVersion) > 0;
}

function createGitHubAutoUpdater({ app, owner, repo, onStateChange }) {
  const currentVersion = app.getVersion();
  const baseUrl = `https://github.com/${owner}/${repo}/releases/latest/download`;

  let state = {
    status: 'idle',
    currentVersion,
    availableVersion: null,
    releaseDate: null,
    percent: 0,
    message: ''
  };
  let downloadedInstallerPath = null;
  let activePromise = null;

  const setState = (patch) => {
    state = { ...state, ...patch };
    try {
      onStateChange?.(state);
    } catch {
      // Ignore UI broadcast errors
    }
    return state;
  };

  const getState = () => state;

  const hasDownloadedUpdate = () =>
    Boolean(
      state.status === 'downloaded' &&
        downloadedInstallerPath &&
        fs.existsSync(downloadedInstallerPath)
    );

  async function downloadVerifiedInstaller(info, isManual) {
    const safeName = path.basename(info.path);
    const updateDir = path.join(os.tmpdir(), 'rhemaverse-updates');
    fs.mkdirSync(updateDir, { recursive: true });
    const destPath = path.join(updateDir, safeName);

    setState({
      status: 'downloading',
      availableVersion: info.version,
      releaseDate: info.releaseDate || null,
      percent: 0,
      message: `Downloading RhemaVerse v${info.version}…`
    });

    const assetUrl = `${baseUrl}/${encodeURIComponent(info.path)}`;
    const res = await fetch(assetUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(10 * 60 * 1000)
    });
    if (!res.ok || !res.body) {
      throw new Error(`Download failed (HTTP ${res.status})`);
    }

    const totalBytes = Number(res.headers.get('content-length')) || info.size || 0;
    const hash = crypto.createHash('sha512');
    const fileStream = fs.createWriteStream(destPath);
    const reader = res.body.getReader();

    let received = 0;
    let lastEmitAt = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = Buffer.from(value);
        hash.update(chunk);
        await new Promise((resolve, reject) => {
          fileStream.write(chunk, (err) => (err ? reject(err) : resolve()));
        });
        received += chunk.length;
        const now = Date.now();
        if (totalBytes > 0 && now - lastEmitAt >= 250) {
          lastEmitAt = now;
          const percent = Math.min(99, Math.round((received / totalBytes) * 100));
          setState({
            status: 'downloading',
            availableVersion: info.version,
            percent,
            message: `Downloading RhemaVerse v${info.version} (${percent}%)…`
          });
        }
      }
      await new Promise((resolve) => fileStream.end(resolve));
    } catch (err) {
      fileStream.destroy();
      try {
        fs.unlinkSync(destPath);
      } catch {}
      throw err;
    }

    if (info.sha512) {
      const actualSha512 = hash.digest('base64');
      if (actualSha512 !== info.sha512) {
        try {
          fs.unlinkSync(destPath);
        } catch {}
        const msg = 'Update file failed checksum verification and was discarded.';
        return setState({ status: isManual ? 'error' : 'idle', percent: 0, message: isManual ? msg : '' });
      }
    }

    downloadedInstallerPath = destPath;
    return setState({
      status: 'downloaded',
      availableVersion: info.version,
      releaseDate: info.releaseDate || null,
      percent: 100,
      message: `RhemaVerse v${info.version} is ready to install.`
    });
  }

  async function checkForUpdates(isManual = false) {
    if (!app.isPackaged) {
      if (isManual) {
        return setState({
          status: 'dev',
          message: 'Auto-updates run in the installed RhemaVerse desktop app.'
        });
      }
      return state;
    }

    if (hasDownloadedUpdate() || state.status === 'downloading') {
      return state;
    }
    if (activePromise) {
      return activePromise;
    }

    activePromise = (async () => {
      try {
        if (isManual) {
          setState({ status: 'checking', message: 'Checking for updates…' });
        }

        const res = await fetch(`${baseUrl}/latest.yml`, {
          redirect: 'follow',
          cache: 'no-store',
          signal: AbortSignal.timeout(12000)
        });

        if (!res.ok) {
          const msg =
            res.status === 404
              ? 'No published updates found yet.'
              : `Update server returned HTTP ${res.status}.`;
          return setState({
            status: isManual ? 'error' : 'idle',
            message: isManual ? msg : ''
          });
        }

        const ymlText = await res.text();
        const info = parseLatestYml(ymlText);
        if (!info) {
          return setState({
            status: isManual ? 'error' : 'idle',
            message: isManual ? 'Update manifest (latest.yml) could not be read.' : ''
          });
        }

        if (!isNewerVersion(info.version, currentVersion)) {
          return setState({
            status: isManual ? 'up-to-date' : 'idle',
            availableVersion: null,
            percent: 0,
            message: isManual ? `RhemaVerse v${currentVersion} is up to date.` : ''
          });
        }

        return await downloadVerifiedInstaller(info, isManual);
      } catch {
        return setState({
          status: isManual ? 'error' : 'idle',
          message: isManual ? 'Could not reach update server (check internet).' : ''
        });
      } finally {
        activePromise = null;
      }
    })();

    return activePromise;
  }

  function installDownloadedUpdate({ relaunch = true } = {}) {
    if (!hasDownloadedUpdate()) return false;
    const args = relaunch ? ['/S', '--force-run'] : ['/S'];
    const child = spawn(downloadedInstallerPath, args, {
      detached: true,
      stdio: 'ignore'
    });
    child.unref();
    downloadedInstallerPath = null;
    return true;
  }

  return {
    getState,
    hasDownloadedUpdate,
    checkForUpdates,
    installDownloadedUpdate
  };
}

module.exports = {
  parseLatestYml,
  compareSemver,
  isNewerVersion,
  createGitHubAutoUpdater
};
