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
  - Translation Tags: Distinct gold capsules (e.g. `KJV`, `NKJV`, `AMP`).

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
     /                      /lower-third                /projector
(Operator Desk)         (vMix / OBS Stream)         (Sanctuary Wall)
 - Lyrics search         - Transparent BG            - High-contrast 4K
 - Audio VU meters       - Clean LoveWorld Ribbon    - Fullscreen lyrics
 - Speech live queue     - 0ms BroadcastChannel      - /stage confidence view
 - SweetAlert modals     - Zero UI buttons           - Auto-resize fonts
```

### Route Specifications:
1. **`/` (Operator Command Center):**
   - Full control console with live audio VU meters, transcription feed, song library, announcement editor, and settings.
2. **`/lower-third` (Streaming Alpha Output):**
   - Renders **strictly** the transparent lower-third graphics without any buttons, scrollbars, or studio controls.
   - Fed into vMix via Web Browser Input or OBS Studio via Browser Source.
3. **`/projector` & `/key` (Auditorium / Switcher Outputs):**
   - High-contrast output designed to be dragged onto a second physical display or switcher key input.
4. **`/stage` (Pastor's Confidence Display):**
   - Clock, countdown, media-desk stage messages, and large-print reading for the pastor's laptop.

---

## ⚡ 4. Real-Time Synchronization Engine

RhemaVerse utilizes a dual-tier synchronization system ensuring zero perceived delay:

```
[ Studio Operator Changes Slide ]
               │
       ┌───────┴───────┐
       ▼               ▼
[ BroadcastChannel ]  [ WebSocket Relay (ws) ]
  (Same PC / 0ms)     (Church LAN / < 5ms)
       │               │
       ▼               ▼
 [ /lower-third ]    [ Other PCs & Projectors ]
```

1. **`BroadcastChannel` API:**  
   When the operator and the browser output run on the same computer, updates transmit through the browser's internal IPC bus with **true 0 millisecond latency**.
2. **WebSocket LAN Relay (`ws`):**  
   When using a dedicated streaming PC or projector laptop, the server relays state updates (`BROADCAST_STATE` → `UPDATE_STATE`) within the window's room across the church local area network in under **5 milliseconds**.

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

## 🖥️ Operator console layout

_Last updated: 2026-11-21_

Broadcast-standard layout (same idea as ProPresenter / vMix): **workspace on the left, Preview above Program on the right**, set-once controls tucked away.

- **Top bar** (`Header.tsx`): File, service, one status line (mic level · engine · speech health), then only **Hotkeys**, **Screens ▾** (open projector / stage monitor / lower-third windows), **Setup ▾** and **Start Mic**. Setup holds what is set once per service: Supervised / Auto-live, Verses only / + topics, camera behind the text (+ input), hide-text-after, speech engine + language + offline-AI download, theme. Engine and language are saved per computer (`rv_speech_engine`, `rv_speech_lang`). Screens ▾ opens named windows, so a second click brings back the same window instead of a duplicate. The Hotkeys button is visible at every width (it used to be hidden below 1536 px).
- **Output column** (`LiveOutputPane.tsx`, beside every module): while the mic is on, **the words being spoken** show at the top of Preview (newest ~160 characters, 2 lines; 1 line on short screens) — so they are visible in every module. **Preview** shows the staged verse with **Go Live (Space)** and ✕; in Auto-live with nothing staged it collapses to one line. **Program** shows what is on the screens, with its status (On screen / Text hidden / Cover on / Blackout), verse ‹ ›, quick translation buttons (KJV NKJV BSB NLT AMP YOR) + **More…** for the rest (grouped by language), Ribbon / Full (L), 30 % / 35 %, **Look ▾** (see *Looks* below; picking one never switches Ribbon / Full or 30 % / 35 %), Clear (C), Cover (B). Both pictures are the same component (`ScreenMonitor.tsx`); only Program draws the camera, on-air video and cover layers. The old floating "Pending approval" dock and the duplicate detection pop-up are gone — Preview replaces them.
- **Sermon workspace** (`EnginePane.tsx`): a one-line live caption (History expands the transcript), then **Heard this service** — the real voice detections and lookups, newest first (kept in `Dashboard` so they survive panel switches). The newest is large with one button (*Preview* when supervised, *Go Live* in Auto-live); earlier ones are rows, click = the same action. In Auto-live each card also has **Preview** (eye icon on rows) to check a verse without it going on screen. The transcript opens from **Transcript** in the Sermon header. A match percentage only appears below 90 %. Topics and Manual lookup open above the list. (Until 2026-10-29 this list showed six fixed sample verses that never changed, and the transcript started with invented sample lines.)
- **Service tools strip** (`TemplateShelf.tsx`): Timer, Stage Messages, Target Giving, Quick Recall as a collapsed strip; a tab opens its drawer, clicking it again closes it (remembered per computer). A running countdown shows on the Timer tab while closed.
- **Visual rules:** amber only for actions that put something on screen (Go Live, Preview, Push Live); rose for live state, Clear and Cover; everything else neutral. Text ≥ 11 px in these panels. No decorative badges or invented numbers (the "4.15 ms latency", "PRIMARY CORE", "LIVE NLP", section numbers 01/02/03 were removed).
- **Projector vs lower third:** `/projector` is the auditorium screen (everything, incl. covers, videos, full slides; controls hide with H). `/lower-third` is the OBS / vMix Browser Source: only the ribbon, transparent around it, never covers. In Ribbon mode the projector shows the slide look behind the strap by default; its **Transparent (OBS / Live Feed)** button removes it. That default changed on 2026-10-29 (it used to start transparent, which left the hall looking at a dark empty screen); the choice is saved per computer under `rv_projector_transparent_v2`, so old saved values from before the change are ignored.
- **Short screens:** the Preview picture shrinks (82 % → 56 % at ≤ 820 px tall → 46 % at ≤ 740 px) so Clear and Cover are always visible without scrolling — measured at 1920×1080, 1366×768 and 1280×720.
- **Pop-up menus** close on an outside click (`hooks/useDismiss.ts`), never on Esc — Esc must always black out.

---

## ⛪ Church setup: Feelworld L4 + vMix, and what RhemaVerse replaces

_Last updated: 2026-11-01 — from photos and videos of the control room (kept locally in `church-setup-media/`, gitignored)._

**Today**: one ASUS laptop runs BibleShow (scripture), VideoPsalm 1.29 (lyrics, announcements, offering accounts) and vMix Pro (videos, fliers, the zonal broadcast, a `green.png` background), out through a USB-to-HDMI adapter into **Feelworld L4 HDMI 3**. The camera arrives over SDI (orange cable → SDI-to-HDMI converter) on **HDMI 1**. The L4 chroma-keys green (Pick = green, tolerance 70) to lay the words over the camera, and shows HDMI 3 full for videos and fliers. L4 HDMI out → FJGEAR splitter → left and right projectors + control-room TV; L4 USB 3.0 → the livestream laptop. The pastor's screen is a separate laptop, cast.

**With RhemaVerse**, on its own free Feelworld input (HDMI 2 or 4). vMix stays as a fallback until RhemaVerse has proven itself in rehearsals.

| Output | Address | Use |
|---|---|---|
| **Switcher feed (green)** | `/key` (Screens ▾) | Into the Feelworld: the strip on solid `#00ff00` (`?color=00b140` to change); videos, fliers, full-screen slides and the live feed fill the picture; no buttons, no camera. Key it like vMix's green today |
| **Pastor's screen** | `/stage` | Clock, countdown, stage messages; the item on screen in large fitted type (scripture with "next", songs, announcements, giving); videos play silently in step; "Hidden on the screens" tag after C |
| Projector | `/projector` | Standalone auditorium screen (not needed on the Feelworld path) |
| Lower third | `/lower-third` | OBS / vMix browser source with real transparency |

- **Strips at 30 % and 35 %** match the church's photos. Announcements, offering accounts and lyrics now use fit-to-box sizing (`ribbon/FitArea.tsx`): the whole sentence on 2–3 big lines, the account number largest (about 108 px at 30 % and 119–128 px at 35 % on 1080p since 2026-11-03, when the card icon was dropped and the size cap lifted so the strip height decides), lyrics filling the strip; the scripture reference is about 35 px gold. Before: announcements were cut to one line ("…ON SUNDAY THE …"), and giving and lyrics were small. Checked by rendering /key at 1920×1080 for all five kinds at both heights.
- **Transitions** (`TransitionSettings` in state; **Transition ▾** under Program): Cut, Fade, Merge, Wipe, Stinger (built-in gold sweep or a library clip; the swap happens halfway), 0.3–1.2 s. Applied to the strip, full-screen slides and fliers on /projector, /key and /lower-third at the same moment; videos fade in. Blackout (Esc) is always instant. The animations are plain CSS keyframes in `index.css`, because Tailwind can't see animation names set from code. (The `animate-fade-in` class used around the app was never defined and does nothing.)
- **Audio mixer** (`services/consoleAudio.ts`; Audio tab in the bottom strip): Video, Live feed and Master, each with a 0–150 % fader, mute and a dB meter (−60…0 dB; a −18 dB tone reads about 70 %). "Send to the sound desk through" picks the output device (Chrome `setSinkId`); saved per computer. The console's video element uses `crossOrigin="anonymous"`: the media server is another port, and without it the mixer hears silence. Chrome may hold the mixer until a click; the panel and the console's sound status warn instead of playing silently.
- **Live feed** (`services/liveFeed.ts`; capture card at the bottom of the Media board; its tile then takes it like any other item): open the zonal link in a Chrome **tab** and log in, then Capture broadcast and pick that tab (keep "share tab audio"). The tab's own playback is silenced (`suppressLocalAudioPlayback`) and its sound goes to the mixer's Live feed channel. Put on screen → full picture on /key (strip still over it), the Program monitor and the pastor's screen. Output windows reach the stream through `window.opener`, so **open them from Screens ▾**; a screen on another computer shows "Zonal broadcast on the screens" instead of the picture.
- **Replaying a video** (fixed 2026-11-02): when a clip ends (not looping) the console's master player records it as stopped on its last frame; pressing Play on a finished clip restarts it from the beginning on every screen (with a seek), while Play after a mid-clip pause resumes. Before, the clip stayed "playing" after it ended, so Play again changed nothing and every screen stayed frozen on the last frame.
- **Full screen on the switcher feed**: F11, or double-click anywhere on the /key window (it has no buttons). Chrome's address bar only shows until then.
- **Video formats**: uploads are test-decoded first; files Chrome can't play are refused with "Export it as MP4 (H.264 video, AAC audio)".

---

## ⌨️ 6. Keyboard Shortcuts & Emergency Controls

_Last updated: 2026-11-01_ — matches `hooks/useBroadcastHotkeys.ts` (ignored while typing in a text box).

| Shortcut | Action |
|---|---|
| **`Space`** | Go Live: puts the Preview verse on screen (with nothing in Preview, re-shows the current one) |
| **`Esc`** | Blackout on / off |
| **`C`** | Hide / show the text, background stays |
| **`B`** | Cover the whole projector screen with the last-used flier (again to remove). Not on the OBS feed |
| **`L`** | Ribbon ↔ full-screen layout |
| **`→` / `←`** | Next / previous verse (keeps the translation on screen) |
| **`1`–`9`** | Translation: 1 KJV, 2 BSB, 3 AMP, 4 NLT, 5 MSG, 6 NKJV, 7 YOR, 8 IBO, 9 HAU |

---

## ⏱️ Countdown Timer Screens

_Last updated: 2026-10-27_

Every place the timer appears shows the same three parts: **date | current time** (12-hour, no seconds, e.g. `4:56 PM`), the **screen heading**, then the **countdown**.

| Where | Layout |
|---|---|
| Projector, full screen + studio mirror | `components/TimerDisplay.tsx` — stacked, sized to fit the screen (same component in both, so the mirror is exact) |
| Projector strap / OBS ribbon (30% / 35%) | `components/ribbon/TimerRibbonContent.tsx` — date + time on top, heading beside the countdown, fitted to the ribbon |
| Stage display | Current time next to the service name; heading above the countdown |

- **Current time** comes from each screen's own clock (`hooks/useNow.ts`), ticking independently of the countdown — it keeps going while the countdown is paused or at 00:00. Set the display computers' clocks correctly.
- **Screen heading** (Timer tab → *Screen Heading*): type anything; it updates every screen live. Defaults to **SERVICE TIME**; clear the box for no heading. Shared studio state field: `timerTitle` (`undefined` = default, `''` = none).
- **Quick-picks** are the operator's own: *Save* adds the typed heading, **×** removes one. Stored per computer in `localStorage` (`rv_timer_title_presets`); starts with Service Time / Service Starts In / Sermon Time / Offering.

**Fixed 2026-10-27:** a projector opened or reloaded while the timer (or a giving / pledge / Rhapsody slide) was on air showed John 3:16 instead — the load-time clean-up treated every slide with text as a Bible verse and replaced any whose "book" wasn't a real Bible book. It now only checks real scripture slides (`isScriptureSlide` in `stores/studioStore.ts`).


---

## Looks — strip and full screen (updated 2026-11-10)

A look paints **both** the strip (30 % / 35 %) and the full screen (`utils/stripStyles.ts`, list in `data/sampleData.ts`).

- **Church defaults** (first in the list, the default): each kind of content keeps the church's own strip, taken from photos of the church screens —
  - **songs**: purple → blue band, bright gold lines top and bottom, gold music notes at the sides;
  - **announcements, offering accounts, Rhapsody, timer, target giving**: royal blue → purple band, thin light lines;
  - **scripture**: deep royal blue band; the reference small in yellow **pinned to the top-right corner** just under the top line ("2 Corinthians 3:18 (KJV)", 11 % of the strip height, sized with container units so the console previews match), the verse in heavy white filling the space under it, centred — a clear gap between them (about 27 px at 1080p 30 %) (`ribbon/ScriptureRibbonContent.tsx`, one fitted layout for the screens and the console previews; the round book icon is gone — only the timer and target giving keep an emblem).
  - Full screen: the night-sky picture.
- **Any other look** paints every strip the same way, at once; picking *Church defaults* again brings back the per-kind strips. Drawn looks (no picture, sharp at any size): **Royal Praise** (purple → blue, gold lines), **Midnight Gold** (navy, warm gold glow), **Crimson Glory** (wine red, gold trim). Picture looks (Night Sky, Cosmic Stardust, Royal Aurora) show the picture in the strip, lightly darkened. LoveWorld Live, Studio Glass and Transparent OBS / NDI keep their own backgrounds.
- **Removed**: Divine Glory Rays and Sanctuary Cathedral (pictures deleted). A screen saved on a removed look opens on Church defaults; Night Sky, the old default, moves to Church defaults once (flag `rhemaverse_looks_v2`), and is kept if picked again.
- **White-text contrast** measured at the strip edges on the /key output: 7 : 1 to 13 : 1 for every look and kind; Royal Aurora is the lowest at 5.2 : 1 (the words carry their dark shadow on top).

- **Fonts loading late** (fixed 2026-11-11): on a freshly opened screen the first slide could stay a size too small, because the browser reported fonts ready before the lyrics font had even started loading. `useFitText` and `useSongCeiling` now also refit on every `loadingdone` font event, and ignore late callbacks from a replaced effect.

## Scripture on the strip (updated 2026-11-12)

Built after the church's own scripture strip (`ribbon/ScriptureRibbonContent.tsx`):

- **Reference** pinned to the top-right corner in yellow, 14 % of the strip height (container units), e.g. "Ephesians 3:9 (KJV)".
- **Verse** in long lines across the full width, **justified** edge to edge, last line centred, `text-wrap: pretty` (no lone last word). Each verse picks its own size and line count: the largest size at which it fits, capped at 38 % of the text area so "Jesus wept." isn't one giant word. Measured at 1080p, 30 %: John 11:35 95 px / 1 line (centred), John 14:6 74 px / 2, Ephesians 3:9 and 2 Corinthians 3:18 65 px / 3, Romans 8:38-39 48 px / 4.
- **Gap rule**: before justifying, the words on each line are measured and the gap justifying would need is worked out; if any line would need more than 0.6 em, the verse is centred instead (word widths and line breaks don't depend on alignment, so it never flips back and forth).
- **Every verse whole, never split:** a long verse just comes out smaller (the fit shrinks it until every word is on the strip). Measured at 1080p 30 %: Romans 8:38-39 (266 characters) 48 px, 2 Corinthians 5:17 AMP (314) 48 px over 4 lines, Esther 8:9 (528, the longest verse) 35 px over 5 lines; 35 % a little larger. → / ← always move one verse. (Splitting long verses into parts was tried and removed on the user's request, 2026-11-12.)

## Quick Recall (rebuilt 2026-11-21)

The **Quick Recall** tab of the service-tools strip (`TemplateShelf.tsx`; rules in `utils/quickRecall.ts`):

- **Scripture only.** `updateState` (studioStore) records a slide when it goes on the screens only if
  `isRecallable`: songs, the timer, offering accounts, target giving, Rhapsody and announcements are never
  recorded (they used to be, as "TIMER 0:0" or "CHURCH GIVING 1:1" cards, and one song pushed the scriptures out).
- **One card per passage** (book, chapter, verse, end verse): a new translation of a verse on screen replaces its
  card and moves it to the top. Up to 30 cards (`RECALL_MAX`), newest first.
- **This service only:** each card keeps `shownAt` (on `VerseItem`) and shows the time; cards older than 12 hours
  (`RECALL_MAX_AGE_MS`), or saved before times were kept, drop off on start and on screen (`freshRecall`).
  **Clear list** empties it. The pastor's "bring it back" voice command uses the same fresh list.
- **Clicking a card puts it in Preview** (the screens keep what they show; Go Live / Space to show it); the card's
  **Live** button shows it at once. Cards say "On screen" / "In Preview". Each card has its own accessible label
  ("Put Romans 8:28 in Preview"), so it isn't confused with its Live button. One line of verse text per card, so
  cards fit the bottom bar.
