# 📺 Broadcast & Projection System Architecture

This document describes the visual design system, routing architecture, lower-third mechanics, and live projection controls in **RhemaVerse**.

---

## 🎨 1. The LoveWorld Ribbon Design System

RhemaVerse's on-screen graphics are inspired by international Christian broadcast networks (such as LoveWorld TV, Daystar, and TBN). The graphics are engineered for maximum legibility over fast-moving camera video, high-brightness sanctuary LED walls, and mobile live streams.

### Key Visual Characteristics:
- **Palette:** Deep Royal Midnight Navy (`#060913` / `#0d1322`) blended with Liquid Gold/Amber gradients (`#f59e0b` ➔ `#d97706`).
- **Glassmorphism & Scrim:** Semi-translucent glass backplates with `backdrop-filter: blur(16px)` and subtle outer glow to prevent text washing out against light-colored church backgrounds or choir robes.
- **Typography:**
  - Scripture Reference Badges: Heavy uppercase sans-serif (`font-mono` / `tracking-wider`).
  - Bible Text: Elegant, readable serif or modern high-contrast sans-serif (`text-2xl` to `text-3xl`).
  - Translation Tags: Distinct gold capsules (e.g. `KJV`, `NIV`, `AMP`).

---

## 📐 2. Screen Height & Positioning Modes

The graphics engine in `apps/web/src/components/LoveWorldRibbon.tsx` supports adaptive height profiles depending on the active content:

| Layout Profile | Screen Allocation | Used For |
|---|---|---|
| **Compact Ribbon** | **Bottom ~30%** of screen | Single-verse scriptures, worship lyrics lines, brief service announcements. Leaves upper 70% clear for pastor's face and podium. |
| **Expanded Ribbon** | **Bottom ~35% - 40%** of screen | Long scriptures with multiple verses, double-bank giving accounts, church emergency notices. |
| **Full Projector** | **100% Fullscreen** | Traditional sanctuary projection mode with centered large text and ambient dark gradient or motion background. |

---

## 🛣️ 3. Multi-Route Broadcast Topology

RhemaVerse separates the operator's workspace from the audience output using dedicated web routes:

```
                      [ RhemaVerse Monorepo ]
                                 │
     ┌───────────────────────────┼───────────────────────────┐
     ▼                           ▼                           ▼
  /studio                   /lower-third                /projector
(Operator Desk)         (vMix / OBS Stream)         (Sanctuary Wall)
 - Lyrics search         - Transparent BG            - High-contrast 4K
 - Audio VU meters       - Clean LoveWorld Ribbon    - Fullscreen lyrics
 - Speech live queue     - 0ms WebSocket Sync        - Stage confidence view
 - SweetAlert modals     - Zero UI buttons           - Auto-resize fonts
```

### Route Specifications:
1. **`/studio` (Operator Command Center):**
   - Full control console with live audio VU meters, transcription feed, song library, announcement editor, and settings.
2. **`/lower-third` (Streaming Alpha Output):**
   - Renders **strictly** the transparent lower-third graphics without any buttons, scrollbars, or studio controls.
   - Fed into vMix via Web Browser Input or OBS Studio via Browser Source.
3. **`/projector` (Auditorium / LED Display):**
   - High-contrast output designed to be dragged onto a second physical display or projector output.

---

## ⚡ 4. Real-Time Synchronization Engine

RhemaVerse utilizes a dual-tier synchronization system ensuring zero perceived delay:

```
[ Studio Operator Changes Slide ]
               │
       ┌───────┴───────┐
       ▼               ▼
[ BroadcastChannel ]  [ Socket.IO Relay ]
  (Same PC / 0ms)     (Church LAN / < 5ms)
       │               │
       ▼               ▼
 [ /lower-third ]    [ Other PCs & Projectors ]
```

1. **`BroadcastChannel` API:**  
   When the operator and the browser output run on the same computer, updates transmit through the browser's internal IPC bus with **true 0 millisecond latency**.
2. **Socket.IO LAN Relay:**  
   When using a dedicated streaming PC or projector laptop, the server relays `STUDIO_STATE_UPDATE` packets across the church local area network in under **5 milliseconds**.

---

## 📹 5. Direct In-App Live Camera Compositing

RhemaVerse features built-in camera capture capabilities:
- **`useCameraVideo` hook:** Interfaces with WebRTC `navigator.mediaDevices.getUserMedia({ video: { ... } })`.
- **Supported Sources:**
  - USB webcams & Cam Links (e.g. Elgato Cam Link 4K).
  - OBS Virtual Camera.
  - vMix Virtual Video (External Output).
  - ATEM Mini USB-C Webcam Output.
- **Toggle Control:** The **"LIVE CAM"** button in the studio header dynamically enables or disables the live video canvas behind the graphics ribbon.

---

## ⌨️ 6. Keyboard Shortcuts & Emergency Controls

For high-pressure church services, operators can use hotkeys without hunting for mouse buttons:

| Shortcut | Action | Description |
|---|---|---|
| **`ESC`** | **Emergency Blackout** | Instantly pulls down on-air graphics (`LIVE OFF`). |
| **`Spacebar`** | **Auto-Live Toggle** | Toggles automated AI scripture projection ON / OFF. |
| **`Arrow Right` / `]`** | **Next Slide** | Advances to next scripture verse or song lyric slide. |
| **`Arrow Left` / `[`** | **Previous Slide** | Returns to previous scripture verse or lyric slide. |
| **`F11`** | **Fullscreen** | Toggles browser fullscreen on projector screens. |
| **`Ctrl + /`** | **Settings** | Opens audio device, camera, and translation preferences. |
