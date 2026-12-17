const path = require('path');
const fs = require('fs');
const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  nativeImage,
  screen,
  session,
  shell,
  desktopCapturer,
  ipcMain
} = require('electron');
const { createGitHubAutoUpdater } = require('./updater.cjs');

const PORT = 8080;
const BASE_URL = `http://localhost:${PORT}`;

let mainWindow = null;
let tray = null;
let runningServer = null;
let isQuitting = false;
let installingUpdate = false;
let updater = null;
const childWindows = new Map();

function resolveResourcePaths() {
  if (app.isPackaged) {
    return {
      serverEntry: path.join(process.resourcesPath, 'server', 'server.cjs'),
      webDistDir: path.join(process.resourcesPath, 'web-dist'),
      iconPath: path.join(process.resourcesPath, 'icon.png')
    };
  }
  const bundlePath = path.resolve(__dirname, '../../server/dist/server.cjs');
  const compiledPath = path.resolve(__dirname, '../../server/dist/server.js');
  return {
    serverEntry: fs.existsSync(bundlePath) ? bundlePath : compiledPath,
    webDistDir: path.resolve(__dirname, '../../web/dist'),
    iconPath: path.resolve(__dirname, '../assets/icon.png')
  };
}

function getSecondaryDisplay() {
  const displays = screen.getAllDisplays();
  if (displays.length < 2) return null;
  const primaryId = screen.getPrimaryDisplay().id;
  return displays.find((d) => d.id !== primaryId) || displays[1];
}

function positionDisplayWindow(win, routePath) {
  const isOutputScreen = routePath === '/key' || routePath === '/projector';
  if (!isOutputScreen) return;
  const secondary = getSecondaryDisplay();
  if (secondary) {
    const { x, y, width, height } = secondary.bounds;
    win.setBounds({ x, y, width, height });
    win.setFullScreen(true);
  }
}

function openOutputRoute(routePath) {
  const key = routePath;
  const existing = childWindows.get(key);
  if (existing && !existing.isDestroyed()) {
    if (existing.isMinimized()) existing.restore();
    existing.focus();
    return existing;
  }

  const { iconPath } = resolveResourcePaths();
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    title: `RhemaVerse — ${routePath}`,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    backgroundColor: routePath === '/key' ? '#00ff00' : routePath === '/lower-third' ? '#00000000' : '#000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  win.setMenuBarVisibility(false);

  win.loadURL(`${BASE_URL}${routePath}`);
  win.once('ready-to-show', () => positionDisplayWindow(win, routePath));
  win.on('closed', () => childWindows.delete(key));
  childWindows.set(key, win);
  return win;
}

function configurePermissions() {
  const allowed = new Set([
    'media',
    'audioCapture',
    'display-capture',
    'clipboard-read',
    'clipboard-sanitized-write',
    'fullscreen'
  ]);
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(allowed.has(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => allowed.has(permission));

  session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
    desktopCapturer
      .getSources({ types: ['window', 'screen'] })
      .then((sources) => {
        if (sources.length > 0) {
          callback({ video: sources[0], audio: 'loopback' });
        } else {
          callback({});
        }
      })
      .catch(() => callback({}));
  });
}

function createMainWindow() {
  const { iconPath } = resolveResourcePaths();
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: 'RhemaVerse — Real-Time Voice Scripture Studio',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#f6f2e8',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  win.setMenuBarVisibility(false);
  win.maximize();

  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.origin === BASE_URL) {
        openOutputRoute(`${parsed.pathname}${parsed.search}`);
        return { action: 'deny' };
      }
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        void shell.openExternal(url);
      }
    } catch {}
    return { action: 'deny' };
  });

  win.on('close', (e) => {
    if (!isQuitting && tray) {
      e.preventDefault();
      win.hide();
    }
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  win.loadURL(BASE_URL);
  mainWindow = win;
}

function createTray() {
  const { iconPath } = resolveResourcePaths();
  if (!fs.existsSync(iconPath)) return;
  const img = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  tray = new Tray(img);
  tray.setToolTip('RhemaVerse — Live on port 8080');

  const showConsole = () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      createMainWindow();
    } else {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  };

  tray.on('double-click', showConsole);
  refreshTrayMenu();
}

function refreshTrayMenu() {
  if (!tray) return;
  const showConsole = () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      createMainWindow();
    } else {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  };

  const state = updater ? updater.getState() : { status: 'idle', availableVersion: null };
  const updateItem =
    state.status === 'downloaded' && state.availableVersion
      ? {
          label: `Restart & Install Update v${state.availableVersion}`,
          click: () => {
            void triggerRestartAndInstall();
          }
        }
      : {
          label: 'Check for Updates…',
          click: () => {
            showConsole();
            void updater?.checkForUpdates(true);
          }
        };

  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Show RhemaVerse Console', click: showConsole },
      updateItem,
      { type: 'separator' },
      { label: 'Switcher Feed — Green (/key)', click: () => openOutputRoute('/key') },
      { label: 'Auditorium Projector (/projector)', click: () => openOutputRoute('/projector') },
      { label: 'Stage Monitor (/stage)', click: () => openOutputRoute('/stage') },
      { label: 'Lower Third (/lower-third)', click: () => openOutputRoute('/lower-third') },
      { type: 'separator' },
      {
        label: 'Open Media Folder',
        click: () => {
          const mediaDir = process.env.MEDIA_DIR || path.join(app.getPath('userData'), 'media');
          fs.mkdirSync(mediaDir, { recursive: true });
          void shell.openPath(mediaDir);
        }
      },
      { type: 'separator' },
      {
        label: 'Quit RhemaVerse',
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ])
  );
}

async function triggerRestartAndInstall() {
  if (!updater || !updater.hasDownloadedUpdate()) return;
  installingUpdate = true;
  isQuitting = true;
  for (const w of childWindows.values()) {
    if (!w.isDestroyed()) w.destroy();
  }
  childWindows.clear();
  if (runningServer) {
    const s = runningServer;
    runningServer = null;
    await s.close().catch(() => {});
  }
  updater.installDownloadedUpdate({ relaunch: true });
  app.quit();
}

function setupUpdater() {
  updater = createGitHubAutoUpdater({
    app,
    owner: 'Hugogrant15',
    repo: 'rhemaverse',
    onStateChange: (nextState) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('rv-update-state', nextState);
      }
      refreshTrayMenu();
    }
  });

  ipcMain.handle('rv-get-version', () => app.getVersion());
  ipcMain.handle('rv-get-update-state', () => updater.getState());
  ipcMain.handle('rv-check-updates', () => updater.checkForUpdates(true));
  ipcMain.handle('rv-install-update', () => triggerRestartAndInstall());
  ipcMain.handle('rv-open-media-folder', () => {
    const mediaDir = process.env.MEDIA_DIR || path.join(app.getPath('userData'), 'media');
    fs.mkdirSync(mediaDir, { recursive: true });
    return shell.openPath(mediaDir);
  });
  ipcMain.handle('rv-quit-app', () => {
    isQuitting = true;
    app.quit();
  });

  if (app.isPackaged) {
    setTimeout(() => {
      void updater.checkForUpdates(false);
    }, 8000);
    setInterval(() => {
      void updater.checkForUpdates(false);
    }, 4 * 60 * 60 * 1000);
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    const mediaDir = path.join(app.getPath('userData'), 'media');
    fs.mkdirSync(mediaDir, { recursive: true });
    process.env.MEDIA_DIR = mediaDir;

    const { serverEntry, webDistDir } = resolveResourcePaths();
    process.env.WEB_DIST_DIR = webDistDir;

    if (!fs.existsSync(serverEntry)) {
      throw new Error(`Missing bundled server at ${serverEntry}. Run "npm run build" first.`);
    }

    const { startServer } = require(serverEntry);
    try {
      runningServer = await startServer({ port: PORT, webDistDir });
    } catch (err) {
      // If port 8080 is already serving RhemaVerse, allow UI to attach cleanly
      console.warn('Could not bind port 8080 (already in use?):', err.message || err);
    }

    configurePermissions();
    setupUpdater();
    createTray();
    createMainWindow();
  });

  app.on('before-quit', async () => {
    isQuitting = true;
    for (const w of childWindows.values()) {
      if (!w.isDestroyed()) w.destroy();
    }
    childWindows.clear();
    if (runningServer) {
      const s = runningServer;
      runningServer = null;
      await s.close().catch(() => {});
    }
    if (!installingUpdate && updater && updater.hasDownloadedUpdate()) {
      updater.installDownloadedUpdate({ relaunch: false });
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && (!tray || isQuitting)) {
      app.quit();
    }
  });
}
