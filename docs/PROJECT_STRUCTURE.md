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
│   │   ├── AnnouncementsStudioPane.tsx # Church Announcements & Offering Accounts coordinator
│   │   ├── announcements/              # Split subcomponents (AnnouncementsList, GivingAccountsList, AnnouncementModal, GivingAccountModal)
│   │   ├── BibleLibraryPane.tsx        # Fast offline Bible book/chapter navigator
│   │   ├── CameraLiveLayer.tsx         # Video player layer for vMix/USB camera capture
│   │   ├── EnginePane.tsx              # Sermon workspace: live caption + history, "Heard this service", topics, manual lookup
│   │   ├── Header.tsx                  # Top bar: File, service, status line, Hotkeys, Screens ▾, Setup ▾, Start Mic
│   │   ├── LeftDock.tsx                # Navigation rail (Sermon, Lyrics, Announcements, Bible)
│   │   ├── LiveOutputPane.tsx          # Output column: Preview (+ Go Live) above Program (+ live controls)
│   │   ├── LookPicker.tsx              # "Look ▾" pop-over: slide templates (moved out of the bottom shelf)
│   │   ├── ScreenMonitor.tsx           # Scaled projector picture, shared by Preview and Program
│   │   ├── ScreenTransition.tsx        # Cut / fade / merge / wipe / stinger between items, on every output
│   │   ├── RhapsodyStudioPane.tsx      # Rhapsody of Realities: today's devotional as a run-through on the strip, scripture chips
│   │   ├── RhapsodyEditor.tsx          # Add / edit a devotional: import a PDF, photo or pasted text, review, save
│   │   ├── MediaBoardPane.tsx          # Media board: numbered tiles (video / flier / audio / live feed), Preview, take bar, FTB, playlist
│   │   ├── VideoDeck.tsx               # Two players per screen: on air + pre-loaded Preview, cross-fade with no gap
│   │   ├── AudioClipPlayer.tsx         # Audio clips to the sound desk (console only, mixer "Audio clips")
│   │   ├── TransitionPicker.tsx        # "Transition ▾" under Program
│   │   ├── AudioMixerPanel.tsx         # Audio tab: faders, mutes, dB meters, output to the sound desk
│   │   ├── LiveFeedPanel.tsx           # Capture the zonal broadcast tab (Video module)
│   │   ├── OtherComputersSection.tsx   # Screens ▾ → addresses for the pastor's laptop and other computers
│   │   ├── ribbon/FitArea.tsx          # Fit-to-box sizing for projected strips (announcement, giving, songs)
│   │   ├── ribbon/GivingRibbonContent.tsx # Offering account on the strip: account name, big yellow number, bank
│   │   ├── ribbon/GivingPlate.tsx       # Offering account as a blue-and-gold plate over the camera (the default); two accounts take turns
│   │   ├── ribbon/FlagFan.tsx           # The fan of 13 national flags on the plate (artwork in public/flags, flag-icons, MIT)
│   │   ├── ribbon/TargetGivingRibbonContent.tsx # Target giving on the strip: title, gold BALANCE / RAISED, progress bar; new-pledge line
│   │   ├── TargetGivingFullScreen.tsx   # Target giving full screen: progress ring, figures, latest pledges, celebration
│   │   ├── GivingFullScreen.tsx        # Full-screen offering slide (projector + console monitors), fitted; two accounts stack
│   │   ├── LoveWorldRibbon.tsx         # The signature 30%/35% broadcast lower-third ribbon
│   │   ├── MultiViewMatrixModal.tsx    # Multi-screen matrix preview modal
│   │   ├── MusicStudioPane.tsx         # Songs: title search, Tonight list, run-through with jump buttons, strip + full previews, backup
│   │   ├── SongEditor.tsx              # Add / edit a song: paste lyrics (headings kept), live slide list + strip preview
│   │   ├── SongImportDialog.tsx        # Import several song files at once (PDF, photo, text, ChordPro), duplicates flagged
│   │   ├── SongFullScreen.tsx          # Full-screen song slide, fitted (projector + console monitors)
│   │   ├── NetworkCastModal.tsx        # Wi-Fi network casting and OBS connection links
│   │   ├── ServiceOrderPane.tsx        # Service rundown / liturgy planner
│   │   ├── SettingsModal.tsx           # Studio preferences, font scales, auto-dismiss timers
│   │   └── TemplateShelf.tsx           # Bottom "service tools" strip: Timer, Stage Messages, Target Giving, Quick Recall
│   │
│   ├── data/                   # Initial datasets and sample church assets
│   │   ├── sampleAnnouncements.ts  # Pre-populated announcements and event slides
│   │   ├── sampleData.ts           # Sample scriptures, visual templates, and default giving accounts
│   │   └── songsData.ts            # Default worship library songs and stanza slides
│   │
│   ├── hooks/                  # Stateful logic & hardware interfaces
│   │   ├── useBroadcastHotkeys.ts      # Global keyboard shortcuts (Space, Esc, L, C, 1-6)
│   │   ├── useSongCeiling.ts           # One text size for every slide of a song (measured off-screen, passed as the fit ceiling)
│   │   ├── useCameraVideo.ts           # Camera hardware enumeration and video capture stream
│   │   ├── usePendingTranslation.ts    # The translation the live verse is switching to (the tapped button pulses while it loads)
│   │   ├── useTargetMoments.ts         # Target giving: counting figures, the new-pledge line, the "target reached" celebration
│   │   └── useRealAudioRecognition.ts  # Web Speech API + Offline Whisper AI speech engine
│   │
│   ├── pages/                  # Display routes & views
│   │   ├── Dashboard.tsx       # Operator Control Cockpit (Studio interface)
│   │   ├── LowerThird.tsx      # Transparent OBS / vMix Browser Source overlay route (`/lower-third`)
│   │   └── Projector.tsx       # Fullscreen Church Hall / Auditorium Projector route (`/projector`)
│   │
│   ├── services/               # Background services and external APIs
│   │   ├── bibleService.ts     # Offline JSON scripture lookup and multi-translation resolver
│   │   ├── documentText.ts     # Text out of an imported PDF (pdf.js) or photo (Tesseract OCR), offline from public/vendor
│   │   ├── songLibrary.ts      # Song library in IndexedDB (moved from localStorage once), song files, backup / restore
│   │   ├── networkMonitor.ts   # Network ping, latency, and online/offline status tracker
│   │   └── whisperClient.ts    # In-browser Transformers.js / ONNX Whisper AI model runner
│   │
│   ├── stores/                 # State management
│   │   └── studioStore.ts      # Global studio state, localStorage caching, BroadcastChannel sync
│   │
│   ├── utils/                  # Pure utility helpers
│   │   ├── alerts.ts           # SweetAlert2 broadcast-themed destructive confirmation dialogs
│   │   ├── rhapsodyImport.ts   # Rhapsody page text → its parts (date, title, scripture, message, prayer, plans); readings for the strip; scripture refs
│   │   ├── stripStyles.ts      # How the strip is painted: Church defaults per kind (song / notices / scripture) or the chosen look
│   │   ├── announcementText.ts # Announcement headline / strip sentence (built from date + place when empty) / extras count
│   │   ├── givingText.ts       # Offering account → its lines (name, number, bank); top-line name with fallback for old accounts
│   │   ├── songText.ts         # Lyrics → parts + 2-line slides, heading detection, title search ranking, song files (ChordPro)
│   │   ├── quickRecall.ts       # Quick Recall rules: scripture only, one card per passage, 30 max, this service only (12 h)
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
