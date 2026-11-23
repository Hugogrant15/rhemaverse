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

_Last updated: 2026-11-01 — working end to end since this date (before, clients listened but nothing was ever sent)._

* **Code**: `apps/web/src/services/networkSync.ts` (one connection per window, reconnects after 1 / 2 / 5 s) and the relay in `apps/server/src/server.ts` (port `8080`). Every `updateState` goes out on BroadcastChannel (this computer) **and** the WebSocket (other computers).
* **No roll-backs**: each update carries `{from, seq}`. A window on this computer receives it twice (BroadcastChannel, then network) and drops the older-or-equal copy.
* **Joining**: a window that connects sends `REQUEST_STATE`; only consoles (`setConsoleStateProvider`, registered by the Dashboard) answer, with a *snapshot* addressed to the requester and used only if it hasn't heard from that console yet. A screen that was asleep never pushes old state onto anyone, and a snapshot taken a split second before a Go Live can't roll back screens that already have the newer verse.
* **Clocks**: the countdown's end time is moved onto the receiver's clock using the message's `sentAt`; the video clock (`videoSync.ts`) also travels over the network and is timed on arrival, so laptops whose clocks differ by seconds still agree. Output sound status stays on BroadcastChannel only (it warns about two outputs feeding one PA, a same-computer problem).
* **Media over the LAN**: other computers load videos and fliers from the media server (`http://<console-ip>:8080/media/...`). Files kept only in one browser's storage cannot be seen elsewhere.
* **The laptop's address can change** when the router reassigns it (seen 2026-11-01: 192.168.1.12 → .24). Screens ▾ → *On another computer* always shows the current address; reserving a fixed address for the RhemaVerse laptop on the church router avoids re-typing it. No server = local-only mode, as before.
* **Verified 2026-11-01** with a separate browser profile on the LAN address standing in for the pastor's laptop: shows the console's verse on first open (< 1 s), follows Go Live, countdown equal to the second, video within 0.02 s of the console, a reload never pushes old state, a burst of rapid changes ends on the console's final state.
* **Rooms** (2026-11-02): each window joins a room — `main` by default; `?room=rehearsal` (or any name) practises without touching the live service, and windows opened from it inherit the room via sessionStorage. Browsers driven by test automation (`navigator.webdriver`) always use `automated-test`. The server relays only within a room. Added after automated tests, run while a real console was open, changed that console (Auto-live, verse, a countdown…); verified afterwards that a `main`-room listener hears nothing from a full test run.
* **Live-change race guard** (`services/liveChange.ts`): translation swaps and verse steps fetch text first; only the latest request may land, and only on the verse it was asked about. (Tapping NKJV then KJV quickly used to end on NKJV when the online answer came back last.) **Voice detections** have their own guard (Dashboard `detectionSeqRef`): words arrive a little at a time ("chapter 5 verse 1" a moment before "verse 17"), and each lookup takes its own time, so only the most recent detection may reach Preview or the screen — an earlier late answer had left 2 Corinthians **5:1** in Preview. The same verse heard again within 5 s isn't looked up again (fewer fetches and re-renders while the preacher keeps talking).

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

---

## 5. Bible Translations & Sources

_Last updated: 2026-11-15_

**One registry:** `apps/web/src/data/translations.ts` is the only list of translations. Every picker, hotkey (1–9), voice command and lookup reads from it — never add a separate list (eight drifting copies used to exist, some offering translations that were never wired up and silently showed KJV under their name).

| Source | Translations | Speed | Offline |
|---|---|---|---|
| Built in (`apps/web/public/bibles/<code>.json`, committed) | KJV; BSB, WEB, ASV, YLT (public domain); Yorùbá, Igbo, Hausa (Biblica open licence, CC BY-SA 4.0 — **credit required**, shown in Settings and the Bible library) | each file (~4–5 MB) loads on first use, then instant | ✅ from the first run, even on a laptop that has never been online |
| bolls.life, per verse | NKJV, NLT, ESV, AMP, MSG, NASB (1995) | ~0.5–1.4 s first verse; rest of chapter prefetched in the background → next verses ~1 ms | ❌ |

- **Built-in files** share one shape: `{ "<Book>": { "<chapter>": ["verse 1", …] } }`; a verse a translation omits is `""`. The free ones are generated from bible.helloao.org by `npm run bibles:fetch [CODE …]` (`apps/web/scripts/fetch-bibles.mjs`), which refuses a file with missing books, fewer than 25,000 verses, or any text failing the scripture check. Re-run it only to add a translation or pick up a corrected text, and commit the result. Adding a free translation: add it to the script's list and to the registry as `source: 'bundled'`. Only `kjv.json` is run through `cleanScriptureText` (it still carries Strong's numbers); cleaning the generated files would strip real numbers such as "144,000".
- **History:** from 2026-10-28 to 2026-10-29 the free translations were downloaded per computer into IndexedDB (`rhemaverse_bibles`). That meant they did not work on a never-online laptop and were lost when browser data was cleared. They are now bundled, and the old database is deleted on start (`purgeUnsafeBibleCache`).
- **NIV is retired** (`RETIRED_TRANSLATIONS`): in Oct 2026 bolls.life began returning a publisher-dispute notice in place of every NIV verse, which RhemaVerse projected. Requests for NIV (button, saved setting, voice) get KJV with an explanation. bolls.life serves the other copyrighted translations without publisher licences, so they can disappear the same way.
- **NASB** (added 2026-11-12, updated 2026-11-15): The Lockman Foundation allows up to 1,000 verses without written permission, with no more than 1,000 held in an electronic store, and slides may show just "(NASB)". NASB (`maxStoredVerses: 1000` in `data/translations.ts`) is saved like the other online translations, but `writeWebVerses` refuses any write that would take it past 1,000 saved verses (it still shows, fetched per verse), and chapter read-ahead stops 180 verses short of the limit. **Settings → Projector & Font → Bible translations** shows a meter ("NASB on this computer: 312 of 1,000 verses", amber at 80 %, red at 95 %) with *Clear NASB*. The full credit links to www.Lockman.org there. bolls.life has only the 1995 edition; its italic supplied words come through in [brackets]. More than that, or NASB 2020, needs a written licence from Lockman.
- **AMP follows the same Lockman rules** (from lockman.org/permission-to-quote, read 2026-11-15): AMP and NASB may each be quoted up to 1,000 verses without written permission, **never a complete book of the Bible**, never more than 1,000 stored electronically; slides may show just "(AMP)" / "(NASB)"; an app must show the full notice with Lockman.org as a link; a livestream or recording must carry the notice in the video (e.g. the stream description). AMP now has `maxStoredVerses: 1000` and the 2015 credit line (bolls.life serves AMP 2015: Gen 1:1 "God (Elohim) created [by forming from nothing]"); the NASB credit lists 1960, 1971, 1977, 1995 (the edition's own years, without 2020). `wouldCompleteBook` refuses to save the chapter that would complete a book (any save of Jude, Philemon, Obadiah, 2–3 John). On start, `purgeUnsafeBibleCache` clears a capped translation already saved past its limit (AMP had been cached without a cap since Oct 2026). Settings shows a meter for both.
- **Nothing unchecked reaches a screen** (`utils/scriptureValidation.ts`, ~0.001 ms per verse): text with links, HTML, "copyright"/notice wording or absurd length is rejected; a chapter where one text fills most verses is rejected (genuine refrains such as Psalm 107 pass). A source that serves non-scripture is switched off for 10 minutes and its cached chapters dropped.
- **Labels are always honest:** `fetchScripturePassage` returns the translation the text ACTUALLY came from; every caller builds the on-screen verse with `verseFromResult(result)`. When the requested translation can't be served (offline, timeout, blocked, verse omitted e.g. Matthew 17:21 in BSB) the verse is KJV **labelled KJV**, and a notice toast explains why. The operator's chosen translation stays selected, and a stand-in verse records `fallbackFor`, so stepping to the next verse (→ / ←, step buttons) goes back to the translation that was asked for; otherwise stepping keeps the translation on screen (`translationToContinue`).
- **Manual selection** (Bible library quick search, book/chapter/verse dropdowns with Preview / Push Live, click-a-verse, Engine panel "Manual" backup) all use the same lookup. The library selector follows the *staged* verse when there is one — it used to follow the live verse, so Preview jumped the selector back and Push Live re-projected the old verse (fixed 2026-10-28). (Previously fallbacks showed KJV or WEB text under the requested name, and cached it that way.)
- **Cache:** bolls.life chapters in `localStorage` under `rv_bible_v4_*`, validated on read. The old per-verse `rv_bible_cache_v3_*` cache is deleted on start (it could hold the NIV notice or mislabelled text). *Clear Bible cache* (File menu, Settings) now actually clears it; the built-in Bibles are part of the app and stay.
- **Read-ahead** (`warmChapter`, Dashboard effect): whenever a verse is in Preview or on screen, its chapter is fetched in the background in the online quick translations (NKJV, NLT, AMP) plus the selected and current translation. A translation switch then comes from this computer (≈ 5–30 ms, measured with 4 s of simulated network latency) and keeps working if the internet drops.
- **Live translation switch** (`fetchForLiveSwitch`, `Dashboard.handleTranslationSwitch` — the one path for the Program buttons, More…, the 1–9 keys and voice): the tapped button / More… list pulses amber while loading (`usePendingTranslation`); after 2 s the console says "⏳ AMP is loading slowly — still trying…"; it waits up to 8 s. It **never stands in KJV**: on failure the verse already on screen stays and the console says e.g. "⚠️ MSG needs internet (this chapter wasn't saved for offline) — still showing NKJV". Messages are console toasts only — the projector, /key and pastor's screen have no message layer.
- **Prepare for service** (Settings → Projector & Font → Bible translations): type chapters ("2 Corinthians 5, Romans 8-9, Psalm 23"; up to 12) → *Save for offline* saves each in every online translation (NKJV, NLT, ESV, AMP, MSG, NASB), with a ✓ / ✕ grid. Each online translation's row shows "N chapters saved for offline" (`savedTranslationStats`). Built-in translations need nothing.
- **localStorage removal** goes through `storageKeys()` (keys read up front): removing while walking `localStorage.key(i)` skipped entries because Chrome reorders the rest — *Clear Bible cache* and the NIV purge used to leave some chapters behind.
- **Voice:** translation names match as whole words, longest first (fixes "new king james" → KJV, "example" → AMP, "the message of…" → MSG). The Message needs "in/from the message"; YOR/IBO/HAU are spoken by name ("in Yoruba").
- **Official keys for later (not yet wired):** ESV — api.esv.org (free, non-commercial); NLT — Tyndale's NLT API (api.nlt.to); NIV — licence from Biblica (no free API); API.Bible (American Bible Society) for other licensed versions. Free terms are non-commercial; a commercial RhemaVerse needs commercial licences.
