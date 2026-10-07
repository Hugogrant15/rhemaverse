# 🎥 vMix & OBS Studio Integration Guide (Layman's Guide)

> **Welcome to the Easy Integration Guide!**  
> If you are a church media volunteer, sound engineer, or pastor, this guide is written for you in simple, plain everyday English. You don't need a degree in computer science to connect RhemaVerse to your church's live video stream!

---

## 💡 The Big Picture (How It Works)

Think of your live broadcast like a television news program:
1. **The Camera** captures Pastor preaching or the choir singing.
2. **vMix or OBS** is the video switcher that sends that video to YouTube, Facebook, or your church projectors.
3. **RhemaVerse** is your **Graphics Operator**. It automatically listens to the sermon, finds Bible verses or worship lyrics, and creates a beautiful TV banner (Lower-Third) across the bottom of the screen.

```
       [ Church Camera ]
              │ (HDMI or USB)
              ▼
   ┌──────────────────────┐
   │ vMix or OBS Studio   │ ◄─────── [ RhemaVerse Lower-Third ]
   │ (Main Video Switcher)│          (Transparent Graphic Banner)
   └──────────┬───────────┘
              │
              ▼
    [ YouTube / Facebook / Projectors ]
```

---

## 🔌 Method 1: Bring RhemaVerse Graphics into vMix (Most Popular)

In this setup, vMix handles all your cameras. RhemaVerse sits on top of your camera feed like a **transparent sheet of glass** with gold-and-navy text.

### What You Need:
- A computer running RhemaVerse (`http://localhost:5173`).
- vMix running on the same PC (or a second PC on the same Wi-Fi / church network).

---

### Step-by-Step for vMix:

#### 1. Open vMix
Click the **"Add Input"** button in the bottom-left corner of the vMix window.

#### 2. Select "Web Browser"
In the left sidebar of the Add Input window, click **Web Browser**.

#### 3. Enter the RhemaVerse URL
- If vMix and RhemaVerse are on the **SAME PC**:
  ```text
  http://localhost:5173/lower-third
  ```
- If RhemaVerse is on a **DIFFERENT PC** on your church network:
  Find the IP address of the RhemaVerse computer (for example `192.168.1.45`) and type:
  ```text
  http://192.168.1.45:5173/lower-third
  ```

#### 4. Set the Resolution
- **Width:** `1920`
- **Height:** `1080`
- Check or select **Alpha Channel / Transparent Background**.
- Click **OK**.

#### 5. Put it on Air
You will now see a new input in vMix showing the transparent RhemaVerse graphics.  
- Under this input, click the **"1"** or **"Overlay 1"** button.
- **Boom!** Whenever Pastor speaks a scripture, or when you click a worship song lyric in RhemaVerse, the golden LoveWorld ribbon animates smoothly over your live camera!

> **💡 Pro Tip:** To hide the graphics, simply click the **"1"** overlay button again to fade it off.

---

## 🎬 Method 2: Bring RhemaVerse Graphics into OBS Studio

OBS Studio uses **Browser Sources** to overlay web graphics with zero lag.

### Step-by-Step for OBS Studio:

#### 1. Add a Browser Source
1. Look at your **Sources** box at the bottom of OBS.
2. Click the **`+` (Plus)** button and choose **Browser**.
3. Name it **"RhemaVerse Graphics"** and click **OK**.

#### 2. Configure the Browser Source
- **URL:** `http://localhost:5173/lower-third`  
  *(Or your church network IP: `http://192.168.1.X:5173/lower-third`)*
- **Width:** `1920`
- **Height:** `1080`
- Check **"Shutdown source when not visible"** (Optional, keeps CPU cool).
- Check **"Refresh browser when scene becomes active"**.
- Click **OK**.

#### 3. Position the Source
Ensure **"RhemaVerse Graphics"** is at the **very top** of your Sources list so it sits above your camera feed.

---

## 📹 Method 3: Import Live Church Camera INTO RhemaVerse

Did you know RhemaVerse can also **display the church camera right inside its own screen**?  
This is perfect for an all-in-one projection monitor or an overflow hall screen.

### How to get the church camera into RhemaVerse:

### Option A: Using OBS Virtual Camera (Free & Easy)
1. Open OBS Studio with your church camera already showing.
2. Click the **"Start Virtual Camera"** button on the bottom right of OBS.
3. Open RhemaVerse in Google Chrome.
4. Click the **LIVE CAM** button in the RhemaVerse top bar (or select your camera in Studio Settings).
5. Choose **"OBS Virtual Camera"** as the video device.
6. The church camera will now appear right behind the golden Bible banner!

### Option B: Using vMix External (Virtual WebCam)
1. In vMix, click the **"Settings"** cog (top-right).
2. Go to **"Outputs / NDI / SRM"**.
3. Under **External 1**, set it to **Output 1**.
4. In the main vMix window, click the gear next to **"External"** at the bottom, and make sure **vMix Video** is active.
5. In RhemaVerse, click the **LIVE CAM** button and select **"vMix Video"**.

### Option C: Using a USB Capture Card (Hardware)
If you have an **ATEM Mini**, **Elgato Cam Link**, or a standard USB HDMI capture card:
1. Plug your camera's HDMI cable into the capture card.
2. Plug the USB end into your RhemaVerse laptop.
3. In RhemaVerse, click the **LIVE CAM** button and choose **"USB Video"** or **"Cam Link"**.

---

## 🖥️ Recommended Church Setup Configurations

### 🟢 Setup 1: Single Laptop Setup (Small to Mid-Sized Church)
*Best if you have one powerful laptop (Intel i7 or Apple M1/M2/M3 with 16GB RAM).*

```
[ Church Camera / Camcorder ]
              │ (Micro HDMI to HDMI cable)
              ▼
    [ USB HDMI Capture Card ] ($15 on Amazon or Jumia)
              │
              ▼ (USB 3.0)
     ┌────────────────────────────────────────────────────────┐
     │                     ONE LAPTOP                         │
     │                                                        │
     │  1. vMix / OBS receives camera                         │
     │  2. RhemaVerse runs in Chrome (picks up speech)       │
     │  3. vMix/OBS overlays RhemaVerse via Browser Input     │
     │  4. Output sent to YouTube / Projector                 │
     └────────────────────────────────────────────────────────┘
```

---

### 🔵 Setup 2: Two Computers (Professional Media Department)
*Best for larger churches with a dedicated Sound/Scripture operator and a dedicated Broadcast/Switcher operator.*

- **PC 1 (Scripture & Audio Operator):**
  - Runs RhemaVerse Studio (`/studio`).
  - Plugged into the church sound mixer via USB or audio line-in so it hears Pastor clearly.
  - Media volunteer clicks lyrics, scriptures, announcements, or lets Auto-Live do it automatically.
- **PC 2 (vMix / OBS Streaming PC):**
  - Connected to the same Wi-Fi router or Ethernet switch as PC 1.
  - Adds a Browser Input pointing to `http://<IP-OF-PC-1>:5173/lower-third`.
  - Streamers see the graphics instantly with **0 second delay**.

---

## 🛠️ Layman's Troubleshooting Guide

### Q1: "The background is black instead of transparent! It is covering Pastor's face!"
- **Fix in vMix:** In the Web Browser input settings, make sure the browser resolution matches your broadcast (e.g. 1920x1080) and click **Reset**. Make sure you pressed **Overlay 1** (not the large Cut/Quick Play button which replaces the whole screen).
- **Fix in OBS:** Open the Browser Source properties, scroll down, and ensure the CSS box is empty or has `body { background-color: rgba(0, 0, 0, 0); margin: 0px auto; overflow: hidden; }`.

### Q2: "Scriptures show on the operator's screen but NOT in vMix / OBS!"
- Check the URL! Make sure vMix is loading:
  ```text
  http://localhost:5173/lower-third
  ```
  Do NOT load `http://localhost:5173/` or `http://localhost:5173/studio` into vMix! The `/lower-third` page is the clean, transparent broadcast output with no buttons or menus.

### Q3: "I made changes to a worship song, but vMix is showing the old text!"
- Right-click the Browser Source in OBS or vMix and click **"Refresh / Reload"**.

### Q4: "vMix Virtual Camera does not show up in Google Chrome!"
- Chrome only checks for cameras when it starts. Close Google Chrome completely, make sure vMix is running with **External** turned ON, and then reopen Chrome.

---

## ⚡ Quick Reference Sheet for Church Volunteers

| What You Want To Do | Where To Click |
|---|---|
| **Clean Output for Stream** | Use URL: `http://localhost:5173/lower-third` |
| **Full Projector Output** | Use URL: `http://localhost:5173/projector` or press `F11` |
| **Instant Blackout (Emergency)** | Press `ESC` or click `LIVE OFF` in the header |
| **Turn Camera Background ON/OFF** | Click `LIVE CAM` in RhemaVerse top bar |
| **Switch Bible Translation** | Click translation badge (e.g., `KJV`, `NIV`, `AMP`) |
