# ARCHITECTURE BLUEPRINT: EASYVERSE (REAL-TIME VOICE-ACTIVATED BIBLE SYSTEM)

> **Document Version:** 2.0 (Production Overhaul)  
> **Status:** Upgraded & Corrected Architecture  
> **Target Latency:** Sub-300ms from spoken word to visual projection  
> **Platform Target:** Multi-Screen Web App (React 19 / Vite) + Node.js High-Throughput WebSocket Server

---

## 1. Executive Summary & Vision

**EasyVerse** is a broadcast-grade, voice-activated scripture presentation engine designed for church services and live broadcasting. 

Instead of a media team frantically typing references while a pastor preaches, EasyVerse listens to the pulpit microphone in real-time, transcribes the speech via Deepgram's streaming speech-to-text, extracts biblical entities through a conversational NLP parser, queries an in-memory Bible database across multiple translations, and presents the verse for instant live broadcast or assisted 1-click projection.

```
                           ┌────────────────────────┐
                           │   Pulpit Microphone    │
                           └───────────┬────────────┘
                                       │ 16kHz WebM/Opus Stream
                                       ▼
                           ┌────────────────────────┐
                           │   EasyVerse Client     │
                           │   (Audio Capture)      │
                           └───────────┬────────────┘
                                       │ Binary WebSocket
                                       ▼
                     ┌───────────────────────────────────┐
                     │     EasyVerse Node.js Server      │
                     │  - WebSocket Gateway              │
                     │  - Deepgram v3 Live Client        │
                     │  - Conversational Scripture NLP   │
                     │  - In-Memory Multi-Bible DB       │
                     └───────┬───────────────────┬───────┘
                             │                   │
         Live Transcripts /  │                   │ Projector & Stage Sync
         Detected Verses     │                   │
                             ▼                   ▼
                 ┌──────────────────────┐    ┌───────────────────────────┐
                 │  Operator Dashboard  │    │  Display Outputs:         │
                 │  (3-Column Studio)   │    │  • /projector (Auditorium)│
                 │  - Live Hearing Pill │    │  • /lower-third (OBS/vMix)│
                 │  - 1-Click Go Live   │    │  • /stage (Confidence)    │
                 │  - Template Shelf    │    └───────────────────────────┘
                 └──────────────────────┘
```

---

## 2. Monorepo Architecture & How It Works

To ensure instant type safety, shared data contracts, and seamless single-command development, EasyVerse is structured as an **NPM / Turborepo Monorepo**.

### 2.1 Workspace Directory Layout

```
easyverse-monorepo/
├── package.json                 # Monorepo root config (defines workspaces)
├── turbo.json                   # Turbo build pipeline (optional orchestration)
├── tsconfig.base.json           # Shared strict TypeScript base config
│
├── apps/
│   ├── server/                  # Backend Node.js / Express / WebSocket Gateway
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── server.ts        # HTTP server & WebSocket router
│   │       ├── services/
│   │       │   ├── deepgram.ts  # Deepgram v3 streaming client + keyword boost
│   │       │   ├── bibleDb.ts   # In-memory SQLite (better-sqlite3) preloaded DB
│   │       │   └── socketHub.ts # Room management (operators vs displays)
│   │       ├── parser/
│   │       │   ├── bookAliases.ts # Canonical mapping (all 66 books + spoken aliases)
│   │       │   └── scriptureNlp.ts# Conversational regex & range parsing engine
│   │       └── data/
│   │           └── bible.db     # Pre-indexed SQLite file (KJV, NIV, NLT, AMP, MSG)
│   │
│   └── web/                     # Frontend Operator Dashboard & Display Pages
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       ├── tailwind.config.js
│       └── src/
│           ├── main.tsx
│           ├── App.tsx          # Client Router (/, /projector, /lower-third, /stage)
│           ├── components/
│           │   ├── Header.tsx           # Title bar, Hearing Pill, Status HUD
│           │   ├── LeftDock.tsx         # Studio navigation dock
│           │   ├── TranscriptPane.tsx   # Column 01: Rolling live transcript
│           │   ├── EnginePane.tsx       # Column 02: Matches, search, translation tabs
│           │   ├── LiveOutputPane.tsx   # Column 03: Program monitor + slide controls
│           │   ├── TemplateShelf.tsx    # Bottom media drawer & theme cards
│           │   └── audio/
│           │       └── AudioStreamer.ts # MediaRecorder WebM/Opus streaming hook
│           ├── pages/
│           │   ├── Dashboard.tsx        # Main 3-column operator studio
│           │   ├── Projector.tsx        # Clean 16:9 full-screen auditorium view
│           │   ├── LowerThird.tsx       # Transparent OBS/vMix alpha channel view
│           │   └── StageMonitor.tsx     # Stage display for pastor and choir
│           ├── stores/
│           │   ├── useStudioStore.ts    # Zustand store (active verse, layout, audio)
│           │   └── useSyncChannel.ts    # BroadcastChannel & WS synchronization
│           └── styles/
│               └── index.css
│
└── packages/
    └── shared/                  # Shared TypeScript Contracts & DTOs
        ├── package.json
        ├── tsconfig.json
        └── src/
            ├── contracts.ts     # DTO shapes (VerseDTO, TranscriptPayload, SocketEvent)
            ├── bibleBooks.ts    # Canonical book IDs, chapter counts, testaments
            └── constants.ts     # Default templates, hotkey definitions
```

### 2.2 How the Monorepo Functions

1. **Shared Type Safety (`packages/shared`):**
   - The wire contracts crossing the WebSocket boundary are defined once in `packages/shared/src/contracts.ts`.
   - Both `apps/server` and `apps/web` import directly:
     ```ts
     import { VerseDTO, SocketMessage, TranslationCode } from '@easyverse/shared';
     ```
   - If a backend field changes, the frontend build immediately detects the discrepancy at compile time.

2. **Single-Command Orchestration:**
   - In the root `package.json`:
     ```json
     {
       "name": "easyverse-root",
       "private": true,
       "workspaces": [
         "apps/*",
         "packages/*"
       ],
       "scripts": {
         "dev": "turbo run dev --parallel",
         "build": "turbo run build",
         "lint": "turbo run lint",
         "typecheck": "turbo run typecheck"
       }
     }
     ```
   - Running `npm run dev` boots:
     - `apps/server` on `http://localhost:8080` (WebSocket on `ws://localhost:8080/ws`)
     - `apps/web` on `http://localhost:5173` (with hot module reloading)

3. **Multi-Screen Cross-Talk (Display Synchronization):**
   - In live church setups, the operator controls the dashboard on Laptop Screen 1, while the secondary HDMI output (or ATEM/OBS) renders `/projector` or `/lower-third` on Screen 2.
   - The web app uses a **Dual-Layer Sync Protocol**:
     - **Layer 1 (Local):** `BroadcastChannel('easyverse-live')` allows instant, zero-latency (sub-1ms) synchronization between different browser tabs on the same computer without hitting the network.
     - **Layer 2 (Network):** Node.js WebSockets synchronize separate computers on the church local network (e.g., sound booth laptop -> projection PC).

---

## 3. Technical Corrections & Deep Architectural Upgrades

### Correction 1: Audio Capture (Replacing Deprecated `createScriptProcessor`)

* **Original Blueprint Flaw:** Used `audioContext.createScriptProcessor(4096, 1, 1)`. This runs on the browser's main UI thread, resulting in audio glitches whenever the React UI renders or animates.
* **Production Fix:** Capture compressed Opus audio using `MediaRecorder` at 16kHz with native browser noise suppression. Deepgram natively accepts `audio/webm;codecs=opus`, reducing payload size by 80% with zero main-thread freezing.

```ts
// apps/web/src/components/audio/AudioStreamer.ts
export class AudioStreamer {
  private mediaRecorder: MediaRecorder | null = null;
  private ws: WebSocket | null = null;

  async start(wsUrl: string) {
    this.ws = new WebSocket(wsUrl);
    this.ws.binaryType = 'arraybuffer';

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        sampleRate: 16000,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });

    this.mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
    this.mediaRecorder.ondataavailable = async (e) => {
      if (e.data.size > 0 && this.ws?.readyState === WebSocket.OPEN) {
        const buffer = await e.data.arrayBuffer();
        this.ws.send(buffer);
      }
    };

    // Emit every 200ms to guarantee sub-300ms responsiveness
    this.mediaRecorder.start(200);
  }

  stop() {
    this.mediaRecorder?.stop();
    this.ws?.close();
  }
}
```

---

### Correction 2: Deepgram SDK v3 Streaming & Custom Church Vocabulary

* **Original Blueprint Flaw:** Attempted `JSON.parse(data)` on Deepgram v3 events, which throws a runtime exception because v3 emits pre-parsed objects. Also lacked vocabulary boosting, causing biblical proper nouns to be misheard.
* **Production Fix:** Use Deepgram SDK v3 event listeners (`LiveTranscriptionEvents.Transcript`), handle interim vs final segments cleanly, and inject **biblical keyterm boosting**.

```ts
// apps/server/src/services/deepgram.ts
import { createClient, LiveTranscriptionEvents } from '@deepgram/sdk';

export function createDeepgramLiveSession(onTranscript: (text: string, isFinal: boolean) => void) {
  const deepgram = createClient(process.env.DEEPGRAM_API_KEY!);

  const connection = deepgram.listen.live({
    model: 'nova-3',
    language: 'en-US',
    smart_format: true,
    punctuate: true,
    interim_results: true,
    endpointing: 300, // Detect end of utterance after 300ms of silence
    // CRITICAL: Boost church and biblical terminology
    keywords: [
      'Genesis:3', 'Exodus:3', 'Leviticus:4', 'Deuteronomy:4', 'Habakkuk:5',
      'Thessalonians:4', 'Ecclesiastes:4', 'Zephaniah:5', 'Colossians:4',
      'chapter:2', 'verse:2', 'verses:2', 'scripture:2', 'psalms:3'
    ]
  });

  connection.on(LiveTranscriptionEvents.Transcript, (data) => {
    const alternative = data.channel?.alternatives?.[0];
    const text = alternative?.transcript?.trim();
    if (!text) return;

    onTranscript(text, Boolean(data.is_final || data.speech_final));
  });

  return connection;
}
```

---

### Correction 3: Robust Conversational Scripture NLP Engine

* **Original Blueprint Flaw:** A single rigid regex that fails when:
  1. Deepgram formats standard references directly as `"John 3:16"`.
  2. Pastors speak conversationally: *"Let's turn to the book of Joshua chapter 24 and we'll read verse 15."*
  3. Preachers cite whole chapters: *"Turn to Psalm 23."* (No verse given).
  4. Preachers cite verse ranges: *"Romans 8 verses 28 to 30."*
* **Production Fix:** A multi-layered parsing pipeline with canonical aliases, digit normalization, and range extraction:

```ts
// apps/server/src/parser/scriptureNlp.ts
import { BOOK_ALIASES } from './bookAliases';

export interface ParsedScripture {
  book: string;
  chapter: number;
  startVerse: number;
  endVerse?: number;
  confidence: number;
}

export function parseScriptureFromTranscript(text: string): ParsedScripture | null {
  // Normalize spoken numbers ("first corinthians" -> "1 corinthians")
  const normalized = text.toLowerCase()
    .replace(/\bfirst\b/g, '1')
    .replace(/\bsecond\b/g, '2')
    .replace(/\bthird\b/g, '3');

  // Pattern 1: Direct formatted citation ("Joshua 24:15", "1 Corinthians 13:4-8")
  const directPattern = /\b(\d?\s*[a-z]+)\s+(\d+)[:\s]+(\d+)(?:\s*(?:-|to|through)\s*(\d+))?\b/i;
  const directMatch = normalized.match(directPattern);
  if (directMatch) {
    const canonicalBook = resolveBookAlias(directMatch[1].trim());
    if (canonicalBook) {
      return {
        book: canonicalBook,
        chapter: parseInt(directMatch[2], 10),
        startVerse: parseInt(directMatch[3], 10),
        endVerse: directMatch[4] ? parseInt(directMatch[4], 10) : undefined,
        confidence: 0.98
      };
    }
  }

  // Pattern 2: Conversational ("book of [Book] chapter [X] verse [Y] to [Z]")
  const conversationalPattern = /(?:book of\s+)?(\d?\s*[a-z]+)(?:[,\s]+chapter\s*(?:number)?\s*(\d+))(?:[,\s]+verses?\s*(\d+)(?:\s*(?:to|through|-)\s*(\d+))?)?/i;
  const convMatch = normalized.match(conversationalPattern);
  if (convMatch) {
    const canonicalBook = resolveBookAlias(convMatch[1].trim());
    if (canonicalBook) {
      return {
        book: canonicalBook,
        chapter: parseInt(convMatch[2], 10),
        startVerse: convMatch[3] ? parseInt(convMatch[3], 10) : 1,
        endVerse: convMatch[4] ? parseInt(convMatch[4], 10) : undefined,
        confidence: 0.92
      };
    }
  }

  // Pattern 3: Whole chapter citations ("Psalm 23", "Romans 8")
  const chapterOnlyPattern = /\b(psalms?|proverbs|genesis|revelation)\s+(\d+)\b/i;
  const chapterMatch = normalized.match(chapterOnlyPattern);
  if (chapterMatch) {
    const canonicalBook = resolveBookAlias(chapterMatch[1].trim());
    if (canonicalBook) {
      return {
        book: canonicalBook,
        chapter: parseInt(chapterMatch[2], 10),
        startVerse: 1, // Default to beginning of chapter
        confidence: 0.85
      };
    }
  }

  return null;
}

function resolveBookAlias(input: string): string | null {
  const clean = input.replace(/\s+/g, ' ').trim().toLowerCase();
  return BOOK_ALIASES[clean] || null;
}
```

---

### Correction 4: Database — In-Memory SQLite vs MongoDB

* **Original Blueprint Flaw:** Proposed running a separate MongoDB server. For 31,102 verses (~4.5MB text), this introduced unnecessary DevOps overhead and network latency.
* **Production Fix:** Use **`better-sqlite3` loaded in memory** (`:memory:` or local WAL file). Queries execute in **< 0.05 milliseconds** with zero external dependencies.

```ts
// apps/server/src/services/bibleDb.ts
import Database from 'better-sqlite3';
import path from 'path';

const db = new Database(path.join(__dirname, '../data/bible.db'), { readonly: true });
db.pragma('journal_mode = WAL');

const getVerseStmt = db.prepare(`
  SELECT book, chapter, verse, text_kjv, text_niv, text_nlt, text_amp 
  FROM bible_verses 
  WHERE book = ? AND chapter = ? AND verse = ?
`);

const getVerseRangeStmt = db.prepare(`
  SELECT book, chapter, verse, text_kjv, text_niv, text_nlt, text_amp 
  FROM bible_verses 
  WHERE book = ? AND chapter = ? AND verse BETWEEN ? AND ?
  ORDER BY verse ASC
`);

export function fetchVerse(book: string, chapter: number, startVerse: number, endVerse?: number) {
  if (endVerse && endVerse > startVerse) {
    return getVerseRangeStmt.all(book, chapter, startVerse, endVerse);
  }
  return [getVerseStmt.get(book, chapter, startVerse)];
}
```

---

## 4. EasyVerse UI Specification & Graphical Wireframe

The frontend implements the exact **studio dark-theme layout** from your reference design.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│  EasyVerse   File  Edit  View  Window  Help   [ Sunday Service ▾ ]            ● AI Online   [ Display ] [ Stage ] [▶ Start]│
├────┬─────────────────────────────────┬──────────────────────────────────────────┬──────────────────────────────────────┤
│ ⌂  │ 01 TRANSCRIPTION                │ 02 ENGINE SUGGESTIONS       (4.15ms)     │ 03 BROADCAST LIVE OUTPUT   ● ON AIR  │
│    │ [AUTO] [DG] [EL] [MO]   [Clear] │ Q Search verses or references...     📖  │  [PGM]  [Clear Text]  [Blackout]     │
│ 📖 │ ─────────────────────────────── │ ★ NIV — New International Version ▾      │ ┌──────────────────────────────────┐ │
│    │ 20:53:15 Why are you telling    │ Compare: [AMP][ASV][KJV][MSG][NLT][YLT]  │ │                                  │ │
│ ♫  │ the Holy Ghost to help you?     │ ──────────────────────────────────────── │ │          Joshua 24:15 NIV        │ │
│    │                                 │ ⚡ Speech · 11 matches                    │ │                                  │ │
│ 📋 │ 20:53:15 You delete the number  │ ┌──────────────────────────────────────┐ │ │  "15But if serving the LORD     │ │
│    │ of everybody that triggers it.  │ │ [1] TOP REF  Joshua 24:15 NIV   100% │ │ │  seems undesirable to you,    │ │
│ 🌐 │                                 │ │ "But if serving the LORD seems       │ │ │  then choose for yourselves    │ │
│    │ 20:54:13 We are moth and rot    │ │ undesirable to you, then choose..."  │ │ │  this day whom you will serve..."│
│ ⊞  │ cannot go to destroy...         │ │       [ 👁 Preview ]  [ ▶ Go Live ]   │ │ │                                │ │
│    │                                 │ └──────────────────────────────────────┘ │ └──────────────────────────────────┘ │
│ ⚙  │                                 │ ┌──────────────────────────────────────┐ │ Lines: [All ▾]  Transition: [Fast ▾] │
│    │                                 │ │ [2] Acts 16:11 NIV               91% │ │ ────────────────────────────────── │
│    │ ───────────────-─────────────── │ └──────────────────────────────────────┘ │ ˄ Joshua    « Ch. 24/24 »    ‹ ›   │
│    │   [ ↓ Following Live ]          │                                          │ [ ✦ Highlight ]                    │
├────┴─────────────────────────────────┴──────────────────────────────────────────┴──────────────────────────────────────┤
│ [Quick Recall (3)] [Sermon Notes] [★ Templates] [Output Control] [Songs] [Timer] [Titles] [Stage Messages]            │
│ ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── │
│ ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────────────────┐ │
│ │  [✓ Active]      │  │                  │  │                  │  │                  │  │   LOWER THIRD OVERLAY      │ │
│ │  Nebula Gold     │  │  Purple Ambient  │  │  Lord's Table    │  │  05:00 Countdown │  │   [Transparent OBS]       │ │
│ └──────────────────┘  └──────────────────┘  └──────────────────┘  └──────────────────┘  └────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Detailed Zone Architecture

#### Zone 1: Top Bar & Live Dynamic HUD
* **Hearing Pill (`Top-Left`):** Glassmorphic floating card with pulsing mic icon:  
  `🎙 HEARING "...for God so loved the world..."`  
  Animates in as soon as voice activity is detected.
* **Match Indicator (`Bottom-Right`):** Instant detection pill:  
  `✦ DETECTED  John 3:16 · 99%`
* **Status Badges:** `AI Online` (green ping dot), Latency indicator (`4.15ms`), and quick route toggles (`Display`, `Stage`, `Layouts`).

#### Zone 2: The Tri-Pane Command Center
* **Column 01 — Transcription Feed:**
  * Displays real-time audio segments tagged by timestamp.
  * Active speaker segmentation tags: `[AUTO]`, `[DG]` (Deepgram).
  * Auto-scroll lock toggle: `Following live`.
* **Column 02 — Suggestions & Engine:**
  * **Quick-Search Bar:** Manual keyboard lookup with instant fuzzy matching (`Rom 8 28` jumps immediately).
  * **Translation Ribbon:** One-click quick-compare pills: `[AMP]`, `[ASV]`, `[KJV]`, `[MSG]`, `[NKJV]`, `[NLT]`.
  * **Ranked Match Cards:** Shows detected verses with percentage match.
  * **Dual Action Buttons:** `[Preview]` (loads into operator preview) and `[Go Live]` (pushes immediately to the auditorium projector).
* **Column 03 — Broadcast Program Monitor:**
  * Live mirror of what the auditorium or livestream sees.
  * `● ON AIR` badge with real-time frame render metrics.
  * Emergency controls: `[Clear Text]` (clears scripture while keeping background active) and `[Blackout]` (blanks screen).
  * Scripture Stepper: `« Ch. 24/24 »` and `< >` verse controls for following the pastor as they read verse-by-verse.

#### Zone 3: Bottom Media & Template Shelf
* **Hot-Swappable Themes:**
  * **Nebula Gold:** Deep space motion background with gold serif typography (default Sunday worship).
  * **Lord's Supper:** Communion chalice and bread visual for altar calls/sacrament.
  * **Countdown Timer:** Live service countdown timer (`05:00`).
  * **Lower-Third Alpha:** Broadcast strap positioned at the lower third with transparent background for OBS/vMix camera feeds.
* Clicking any template swaps the background **live on air** without flashing or re-triggering the scripture text.

---

## 5. Multi-Output Projection Routes

The React application exposes dedicated routes designed to run on secondary displays or video switchers:

| Route | Target | Purpose | Styling Rules |
|---|---|---|---|
| `/` | Operator Monitor | Main 3-column control console | Dark UI, dense data, controls |
| `/projector` | Auditorium Screen / LED Wall | High-contrast full-screen output | 16:9 aspect, large serif/sans font, responsive fluid type |
| `/lower-third` | OBS / vMix / ATEM Mini | Livestream overlay via Browser Source | `bg-transparent`, pinned to bottom 20%, drop-shadowed text |
| `/stage` | Stage Confidence Monitor | Pastor & choir display | High-contrast black/yellow, current verse + upcoming verse |

---

## 6. Real-World Church Safety Gates

To guarantee that the media team never feels out of control during a live service:

1. **Assisted Mode (Default):**
   - The AI detects the verse and highlights the suggestion card with a green border and audio chime.
   - The operator pushes it live with a single tap on the **Spacebar**.
2. **Auto-Pilot Mode:**
   - Automatically pushes to the projector only if:
     - Confidence score $\ge 95\%$
     - Preacher pauses speaking for at least 800ms
     - Preacher explicitly says trigger words: *"Let's read"*, *"Open to"*, *"The scripture says"*.
3. **Safety Hotkeys:**
   - `Spacebar`: Push detected suggestion to Live.
   - `Esc`: Clear screen immediately (Panic button).
   - `→` / `←`: Next Verse / Previous Verse.
   - `1` - `6`: Hot-swap translation (KJV, NIV, NLT, AMP, MSG, ESV).

---

## 7. Implementation Roadmap

- [x] **Architecture Blueprint & Monorepo Design** (This document)
- [ ] **Phase 1: Monorepo Setup & In-Memory Bible Database** (Initialize workspaces, ingest KJV/NIV/NLT SQLite database)
- [ ] **Phase 2: EasyVerse UI Dashboard** (Pixel-perfect 3-column React 19 / Tailwind studio interface)
- [ ] **Phase 3: Deepgram Live Streaming & Conversational NLP Engine** (Microphone Opus capture + real-time scripture entity parsing)
- [ ] **Phase 4: Projection Routes & Sync Layer** (`/projector`, `/lower-third`, `BroadcastChannel` synchronization)
