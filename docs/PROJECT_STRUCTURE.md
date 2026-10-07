# RhemaVerse — Project Structure

RhemaVerse is an AI-powered, real-time voice scripture recognition and broadcast presentation system tailored for churches and live television ministries. It features sub-millisecond local screen synchronization, stateful sermon context parsing, offline AI fallback, and multi-display outputs (Auditorium Projector, OBS/vMix Transparent Overlays, and Operator Studio).

---

## 1. Monorepo Architecture Overview

The repository is organized as a lightweight TypeScript workspace monorepo:

```
rhemaverse/
├── apps/
│   ├── web/                    # React 19 + Vite 6 + Tailwind CSS Studio & Presentation App
│   └── server/                 # Node.js + WebSocket synchronization bridge & NLP utilities
├── packages/
│   └── shared/                 # Shared contracts, types, and Bible metadata
├── docs/                       # Comprehensive technical and integration guides
├── package.json                # Root workspace configuration
└── tsconfig.base.json          # Shared compiler options
```

---

## 2. Web Application Structure (`apps/web/`)

The web frontend is the core runtime that powers both the operator's control cockpit and the live projector/broadcast outputs.

```
apps/web/
├── public/                     # Static assets, wallpapers, and sample media
├── src/
│   ├── components/             # Reusable UI modules & studio panels
│   │   ├── AnnouncementsStudioPane.tsx # Church Announcements & Offering Accounts Manager
│   │   ├── BibleLibraryPane.tsx        # Fast offline Bible book/chapter navigator
│   │   ├── CameraLiveLayer.tsx         # Video player layer for vMix/USB camera capture
│   │   ├── EnginePane.tsx              # Audio level meter, NLP matches, and translation switcher
│   │   ├── Header.tsx                  # Top status bar, mic toggles, Auto-Live, and camera switches
│   │   ├── LeftDock.tsx                # Navigation rail (Sermon, Lyrics, Announcements, Bible)
│   │   ├── LiveOutputPane.tsx          # Live on-air mirror canvas (PGM), hotkey controls
│   │   ├── LoveWorldRibbon.tsx         # The signature 30%/35% broadcast lower-third ribbon
│   │   ├── MultiViewMatrixModal.tsx    # Multi-screen matrix preview modal
│   │   ├── MusicStudioPane.tsx         # Worship Library, lyrics parser, edit/delete modals
│   │   ├── NetworkCastModal.tsx        # Wi-Fi network casting and OBS connection links
│   │   ├── ServiceOrderPane.tsx        # Service rundown / liturgy planner
│   │   ├── SettingsModal.tsx           # Studio preferences, font scales, auto-dismiss timers
│   │   ├── TemplateShelf.tsx           # Visual theme selector (Royal Gold, Night Sky, Aurora, etc.)
│   │   └── TranscriptionPane.tsx       # Continuous rolling speech transcript
│   │
│   ├── data/                   # Initial datasets and sample church assets
│   │   ├── sampleAnnouncements.ts  # Pre-populated announcements and event slides
│   │   ├── sampleData.ts           # Sample scriptures, visual templates, and default giving accounts
│   │   └── songsData.ts            # Default worship library songs and stanza slides
│   │
│   ├── hooks/                  # Stateful logic & hardware interfaces
│   │   ├── useBroadcastHotkeys.ts      # Global keyboard shortcuts (Space, Esc, L, C, 1-6)
│   │   ├── useCameraVideo.ts           # Camera hardware enumeration and video capture stream
│   │   └── useRealAudioRecognition.ts  # Web Speech API + Offline Whisper AI speech engine
│   │
│   ├── pages/                  # Display routes & views
│   │   ├── Dashboard.tsx       # Operator Control Cockpit (Studio interface)
│   │   ├── LowerThird.tsx      # Transparent OBS / vMix Browser Source overlay route (`/lower-third`)
│   │   └── Projector.tsx       # Fullscreen Church Hall / Auditorium Projector route (`/projector`)
│   │
│   ├── services/               # Background services and external APIs
│   │   ├── bibleService.ts     # Offline JSON scripture lookup and multi-translation resolver
│   │   ├── networkMonitor.ts   # Network ping, latency, and online/offline status tracker
│   │   └── whisperClient.ts    # In-browser Transformers.js / ONNX Whisper AI model runner
│   │
│   ├── stores/                 # State management
│   │   └── studioStore.ts      # Global studio state, localStorage caching, BroadcastChannel sync
│   │
│   ├── utils/                  # Pure utility helpers
│   │   ├── alerts.ts           # SweetAlert2 broadcast-themed destructive confirmation dialogs
│   │   ├── clientScriptureNlp.ts # Stateful regex parser, translation switcher, and pastor directives
│   │   └── lyricsDocumentParser.ts # Text, PDF, and ChordPro songsheet parser
│   │
│   ├── App.tsx                 # Root router routing between Studio, Projector, and LowerThird
│   ├── index.css               # Global Tailwind CSS directives and custom font imports
│   └── main.tsx                # React DOM entry point
│
├── index.html                  # HTML entry point with dark-mode defaults
├── package.json                # Web app dependencies (React 19, Lucide, Transformers.js)
├── tailwind.config.js          # Tailwind design tokens, typography, and animations
└── vite.config.ts              # Vite bundler configuration
```

---

## 3. Server Application Structure (`apps/server/`)

The server app provides an optional LAN synchronization bridge and server-side NLP utilities:

```
apps/server/
├── src/
│   ├── parser/
│   │   └── scriptureNlp.ts     # Server-side scripture recognition algorithms
│   └── index.ts                # WebSocket broadcast relay server (port 8080)
├── package.json
└── tsconfig.json
```

---

## 4. Key Runtime Routes

| Route | Target Audience | Primary Function |
| :--- | :--- | :--- |
| **`/`** | Media Operator | Comprehensive control cockpit with voice capture, preview deck, worship library, and state management. |
| **`/projector`** | Congregation / In-house TV | Fullscreen display optimized for church hall projectors and LED walls. Supports live camera background. |
| **`/lower-third`** | Livestream / vMix / OBS | 100% transparent browser source outputting only the LoveWorld scripture ribbon and graphic overlays. |
