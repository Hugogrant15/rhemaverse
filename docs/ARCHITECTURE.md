# RhemaVerse — System Architecture

This document details the high-level architecture, synchronization pipelines, state management, and video processing flows that power RhemaVerse.

---

## 1. System Architecture Diagram

```
                                 ┌─────────────────────────┐
                                 │   PASTOR / PREACHER     │
                                 │ (Speech & Video Source) │
                                 └────────────┬────────────┘
                                              │
                     ┌────────────────────────┴────────────────────────┐
                     ▼                                                 ▼
          [ Live Audio Stream ]                             [ Live Camera Feed ]
          (Mic / Virtual Cable)                             (HDMI / vMix Video / USB)
                     │                                                 │
                     ▼                                                 ▼
      ┌─────────────────────────────┐                    ┌───────────────────────────┐
      │  Speech Recognition Engine  │                    │     useCameraVideo Hook   │
      │  - Web Speech API (Cloud)   │                    │  - Hardware Enumerator    │
      │  - Whisper AI (Offline ONNX)│                    │  - 1080p 60fps MediaStream│
      └──────────────┬──────────────┘                    └─────────────┬─────────────┘
                     │                                                 │
                     ▼                                                 │
      ┌─────────────────────────────┐                                  │
      │ Stateful Scripture NLP Core │                                  │
      │  - Armed Context Buffer     │                                  │
      │  - Directive Recognizer     │                                  │
      └──────────────┬──────────────┘                                  │
                     │                                                 │
                     ▼                                                 │
      ┌─────────────────────────────┐                                  │
      │      useStudioState()       │                                  │
      │  (Global Single Store)      │                                  │
      └──────┬───────────────┬──────┘                                  │
             │               │                                         │
             ▼               ▼                                         │
     [BroadcastChannel]  [WebSocket Relay]                             │
       (Same-Device         (Cross-PC LAN                             │
          < 1ms)               Network)                                │
             │               │                                         │
             └───────┬───────┘                                         │
                     │                                                 │
       ┌─────────────┴────────────────┐                                │
       ▼                              ▼                                ▼
┌──────────────┐              ┌───────────────┐              ┌──────────────────┐
│ /projector   │              │ /lower-third  │              │ Live Output Pane │
│ (Auditorium  │              │ (vMix / OBS   │              │ (Operator Studio │
│ Full Screen) │              │  Alpha Key)   │              │  Program Mirror) │
└──────────────┘              └───────────────┘              └──────────────────┘
```

---

## 2. Dual-Channel State Synchronization

RhemaVerse allows operators to manage scriptures, lyrics, and giving on one laptop, while projecting onto separate monitors, projectors, or dedicated broadcast computers.

### Channel 1: `BroadcastChannel` (Local 0ms Same-Device Sync)
* **API**: Browser standard `new BroadcastChannel('rhemaverse_sync')`.
* **Latency**: Under 1 millisecond.
* **Mechanism**: Whenever `updateState(...)` is invoked in the dashboard, the entire updated state snapshot is posted across the local channel and saved to `localStorage`.
* **Zero Overhead**: Does not rely on network adapters or Wi-Fi; communicates directly between browser tabs and windows on the same PC.

### Channel 2: Network WebSockets (Cross-Device LAN Sync)
* **Transport**: Local network WebSocket server running on port `8080` via `apps/server/src/index.ts`.
* **Use Case**: Allows an operator sitting near the sound console with a laptop to drive the projection PC connected to the main church projector and the streaming PC running vMix at the back of the auditorium.
* **Resilience**: The client silently fails over to local-only mode if the WebSocket server is not running, ensuring uninterrupted local operation.

---

## 3. Video Pipeline & Camera Integration

RhemaVerse features a direct hardware video capture pipeline:

1. **Hardware Detection**:
   * Uses `navigator.mediaDevices.enumerateDevices()` to scan all `videoinput` devices.
   * Labels virtual video drivers (`vMix Video`, `OBS Virtual Camera`) alongside physical capture cards (Elgato Cam Link, USB Video Capture, PTZ cameras).
2. **Stream Management (`useCameraVideo.ts`)**:
   * Initializes hardware tracks with constraints: `{ width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 60 } }`.
   * Automatically releases hardware camera locks when toggled off to avoid hardware resource contention.
3. **Hardware Rendering (`CameraLiveLayer.tsx`)**:
   * Attaches the `MediaStream` directly to a `<video>` element with `autoPlay`, `playsInline`, and `muted`.
   * Positions the video feed as a background layer beneath transparent overlays and gradient contrast veils.

---

## 4. State Shape & Key Fields (`StudioState`)

The studio state is held in a unified reactive model:

* **`activeVerse`**: The currently on-air entity (Scripture verse, Worship slide, Announcement, or Giving Account).
* **`stagedVerse`**: The pending entity in Supervised Approval mode awaiting operator confirmation.
* **`isOnAir`**: Boolean flag indicating live projection status.
* **`isAutoLive`**: Toggles between hands-free automatic projection and supervised staging.
* **`cameraEnabled`**: Toggles the live camera / vMix video background.
* **`selectedCameraId`**: The device ID of the chosen camera input.
* **`ribbonHeight`**: Controls ribbon height (`30%`, `35%`, or `auto`).
* **`givingAccounts`**: Church offering bank accounts for instant financial presentations.
