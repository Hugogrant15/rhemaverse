# RhemaVerse Church Installation & Handover Guide

_Last updated: 2026-12-17 — Standalone Windows Desktop App (`RhemaVerse-Setup-1.0.2.exe`) with Unified `.zip` Backup & Automatic Updates_

---

## What You Need on a USB Flash Drive

1. **The Installer:** `apps/desktop/release/RhemaVerse-Setup-1.0.2.exe` *(or download latest from GitHub Releases)*
2. **One Unified Church Backup File:** `rhemaverse-full-backup-YYYY-MM-DD.zip` *(contains ALL songs, announcements, prayers, offering accounts, Rhapsody, settings, **AND all uploaded videos, fliers & audio**)*
3. **Your Deepgram API Key** *(copied from [console.deepgram.com](https://console.deepgram.com) — never saved inside backups or git)*

---

## Step 1: Export Everything From Your Current Laptop (30 seconds)

1. Open RhemaVerse on your laptop (where your songs, announcements, prayers, offering accounts, Rhapsody devotionals, and uploaded videos/fliers live).
2. Click **`File` → `Export full church backup…`**.
3. Save the single **`rhemaverse-full-backup-YYYY-MM-DD.zip`** file onto your USB flash drive. *(It bundles both your studio data and every video, flier image, and audio file automatically!)*

---

## Step 2: Install RhemaVerse on the Church Laptop (2 minutes)

1. Double-click **`RhemaVerse-Setup-1.0.2.exe`** on the church laptop.
   - If Windows SmartScreen shows *"Windows protected your PC"* on first install, click **`More info` → `Run anyway`**.
2. Click through the installer (`Next` → `Install` → `Finish`).
   - No Node.js, no Python, no VS Code, and no terminal commands are required on the church laptop.
3. Launch **RhemaVerse** from the Desktop icon or Start Menu.
   - If Windows Firewall asks whether to allow RhemaVerse on Private networks, click **Allow** so the pastor's stage monitor or other laptops on the church Wi-Fi can connect.

---

## Step 3: Restore Everything in 1 Click (Lyrics + Decks + Videos)

1. Inside RhemaVerse on the church laptop, click **`File` → `Restore church backup…`**.
2. Pick your **`rhemaverse-full-backup-YYYY-MM-DD.zip`** file from your USB drive → confirm **Restore & Reload**.
   - All your **Songs, Announcements, Opening Prayers, Offering Accounts, Rhapsody articles, Video/Image Framing, AND all Videos, Fliers & Audio** restore automatically in one step!
3. *(Optional)* To back up or restore **only Media** later, use the **`Back up`** / **`Restore`** buttons in the top-right bar of the **Media** tab, or click **`File` → `Open media folder`** to view `%APPDATA%\@rhemaverse\desktop\media` directly.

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

Installed laptops (`v1.0.1+`) automatically check **`Hugogrant15/rhemaverse`** GitHub Releases in the background when connected to the internet, download verified updates silently, and show the **Update Modal** (`Restart & Install` or `Update After Service`) without interrupting live services.

### One-Time Setup on GitHub (10 seconds)
1. Open **`https://github.com/Hugogrant15/rhemaverse`** → **Settings** → scroll to **Danger Zone** → **Change repository visibility** → switch to **Public**.
   - *(No second repository and no manual tokens/secrets are needed — GitHub Actions publishes releases automatically using the built-in `GITHUB_TOKEN`.)*

### How to Ship Future Updates to Every Church Laptop
1. Bump `"version"` in `package.json` and `apps/desktop/package.json` (e.g. `1.0.1` → `1.0.2`).
2. Commit and push to `main`, then create & push a matching tag:
   ```bash
   git tag v1.0.2
   git push origin v1.0.2
   ```
3. GitHub Actions (`.github/workflows/release-desktop.yml`) automatically runs tests, builds the hashed `RhemaVerse-Setup-1.0.2.exe` + `latest.yml`, and attaches them to the GitHub Release. Every installed church laptop will automatically download it next time it has internet and prompt to install.
