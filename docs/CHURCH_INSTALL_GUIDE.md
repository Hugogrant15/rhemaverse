# RhemaVerse Church Installation & Handover Guide

_Last updated: 2026-12-17 — Standalone Windows Desktop App (`RhemaVerse-Setup-1.0.1.exe`) with Automatic Updates_

---

## What You Need on a USB Flash Drive

1. **The Installer:** `apps/desktop/release/RhemaVerse-Setup-1.0.1.exe`
2. **Your Church Data Backup File:** `rhemaverse-church-backup-YYYY-MM-DD.json` *(exported from your laptop)*
3. **Your Media Folder (optional, if you already uploaded videos/fliers/audio):** copy `apps/server/media/`
4. **Your Deepgram API Key** *(copied from [console.deepgram.com](https://console.deepgram.com) — never save inside git)*

---

## Step 1: Export Everything From Your Current Laptop (30 seconds)

1. Open RhemaVerse on your laptop (where your songs, announcements, prayers, offering accounts, and Rhapsody devotionals live).
2. Click **`File` → `Export full church backup…`**.
3. Copy the downloaded `rhemaverse-church-backup-YYYY-MM-DD.json` file onto your USB flash drive.
4. Also copy the folder `c:\Users\Hp\Desktop\rhemaverse\apps\server\media\` onto the USB flash drive so your videos, fliers, and audio clips come with you.

---

## Step 2: Install RhemaVerse on the Church Laptop (2 minutes)

1. Double-click **`RhemaVerse-Setup-1.0.1.exe`** on the church laptop.
   - If Windows SmartScreen shows *"Windows protected your PC"* on first install, click **`More info` → `Run anyway`**.
2. Click through the installer (`Next` → `Install` → `Finish`).
   - No Node.js, no Python, no VS Code, and no terminal commands are required on the church laptop.
3. Launch **RhemaVerse** from the Desktop icon or Start Menu.
   - If Windows Firewall asks whether to allow RhemaVerse on Private networks, click **Allow** so the pastor's stage monitor or other laptops on the church Wi-Fi can connect.

---

## Step 3: Restore Your Church Data & Media

1. Inside RhemaVerse on the church laptop, click **`File` → `Restore church backup…`**.
2. Pick `rhemaverse-church-backup-YYYY-MM-DD.json` from your USB drive → confirm **Restore & Reload**.
   - All your **Songs, Announcements, Opening Prayers, Offering Accounts, Rhapsody articles, and Video/Image Framing** appear immediately.
3. To transfer your **Videos, Images & Audio clips**:
   - Right-click the **RhemaVerse** icon in the Windows System Tray (bottom-right near the clock) → click **`Open Media Folder`**.
   - Paste the `files/` folder and `library.json` from your USB `media/` folder into that folder (`%APPDATA%\RhemaVerse\media`).
   - *(Tip: keeping media in `%APPDATA%\RhemaVerse\media` means installing future RhemaVerse updates will **never** overwrite your church's media.)*

---

## Step 4: Turn On Voice Detection

1. Open **`Setup`** (top-right bar) → **`Speech engine`**.
2. Keep **`Automatic (recommended)`** selected.
3. Paste your **Deepgram API key** into the **`Deepgram API key`** box.
   - When internet is connected: uses **Deepgram Nova-3** (`~0.5s` speed, 66 Bible books boosted).
   - If internet drops: switches automatically to the built-in **Offline AI** (`Download offline AI (~39 MB)` once while online so it is cached locally).
   - If you ever open `http://localhost:8080` in **Google Chrome**, **Chrome Speech (`en-NG`)** also remains available as an option.

---

## Step 5: Connect Displays & Video Switcher

- **Video Switcher (Feelworld / ATEM / vMix):** Click **`Screens` → `Switcher feed — green` (`/key`)** or right-click the Tray icon → **Switcher Feed**. When Display #2 (HDMI to switcher) is plugged in, RhemaVerse automatically snaps `/key` fullscreen onto Display #2!
- **Auditorium Projector (direct HDMI):** Click **`Screens` → `Projector (auditorium)` (`/projector`)**.
- **Pastor's Stage Monitor (over Church Wi-Fi):** Click **`Screens`** → copy the **Pastor's screen** LAN address (`http://192.168.x.x:8080/stage`) and open it in Chrome (`F11` fullscreen) on the pulpit laptop.
- **OBS / vMix Browser Source:** Set Browser Source URL to `http://localhost:8080/lower-third` (or the LAN IP on another PC).

---

## Step 6: Automatic Updates (One-Time Setup + Shipping Future Updates)

Installed laptops (`v1.0.1+`) automatically check **`Hugogrant15/rhemaverse-releases`** in the background when connected to the internet, download verified updates silently, and show a **`Update vX.Y.Z · Restart`** button in the top bar (without interrupting live services).

### One-Time Setup on GitHub (2 minutes)
1. Create an empty **Public** GitHub repository named **`Hugogrant15/rhemaverse-releases`** (this keeps your `Hugogrant15/rhemaverse` source code private while allowing church laptops to download updates with zero tokens).
2. In GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens**, create a token scoped **only** to `Hugogrant15/rhemaverse-releases` with **`Contents: Read and write`**.
3. Open `Hugogrant15/rhemaverse` → **Settings → Secrets and variables → Actions** and add a repository secret named **`RELEASES_REPO_TOKEN`** with that token.

### How to Ship Future Updates to Every Church Laptop
1. Bump `"version"` in `package.json` and `apps/desktop/package.json` (e.g. `1.0.1` → `1.0.2`).
2. Commit and push to `main`, then create & push a matching tag:
   ```bash
   git tag v1.0.2
   git push origin v1.0.2
   ```
3. GitHub Actions (`.github/workflows/release-desktop.yml`) automatically runs tests, builds the signed/hashed `RhemaVerse-Setup-1.0.2.exe` + `latest.yml`, and publishes them to `Hugogrant15/rhemaverse-releases`. Every installed church laptop will automatically download it next time it has internet and prompt **`Update v1.0.2 · Restart`**.
