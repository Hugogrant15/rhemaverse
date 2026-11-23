# 🎵 Worship Library, Announcements & Giving Architecture

This document outlines the lyrics management engine, church announcements deck, and giving/tithes display modules in **RhemaVerse**.

---

## 🎶 1. Worship & Praise Lyrics Architecture

Rebuilt 2026-11-04. The panel (`components/MusicStudioPane.tsx`) is made for a large library and for worship leaders who move freely between verses, choruses and bridges.

### Adding songs
- **Paste is the main way in** (`SongEditor.tsx`): title, optional artist, then the whole song copied from a lyrics page, headings included. The right side lists the slides it makes and shows a live strip preview. Edit shows the text **exactly as pasted** (kept in `SongItem.lyrics`; the slides are made from it).
- **Headings** — Verse 1, Pre-chorus, Chorus, Bridge, Solo:, Choir, Leader, All, Repeat, (x2), Vamp, Tag, Ad-lib, Refrain… — label the parts in the app and **never reach the screens** (`isSectionLabel` in `utils/songText.ts`). A heading straight after another describes the same part ("Bridge" + "Solo:" → `BRIDGE · SOLO`).
- **Up to three lines per slide** (since 2026-11-04, matching the church strip), shared out evenly so no line is left alone (4 → 2+2, 5 → 3+2, 7 → 3+2+2); a line of 55+ characters counts as two rows (it wraps), so no slide needs more than three rows; in pasted order; a blank line always starts a new slide. "The Living Word" (Praise Night 22) → 23 slides.
- **Import** (`SongImportDialog.tsx`): several files at once — PDF and photos through the offline reader used by Rhapsody (`services/documentText.ts`), text and ChordPro (chords removed, `{title}` / `{artist}` / `{soc}` read). A review list comes first; songs whose title is already in the library are flagged and unticked.
- Removed: the "Cloud Search" (it filled the box with invented lyrics when the site had no match) and the "AI Lyric Auto-Follow" switch (it did nothing).

### Finding and showing songs
- **Search by title** (`searchSongs`): exact title, then titles starting with it, a title word starting with it, titles containing it; a lyric line matches last, with the line shown under the result. Capitals and punctuation are ignored. `/` jumps to the box, Enter opens the top result. Up to 150 results are listed. 2,000 songs: search answers in about 0.1 s.
- **Tonight** list: star songs before the service; they sit at the top (per computer, `rhemaverse_tonight_songs`).
- **Run-through**: every slide in order with its part label, ● LIVE and NEXT. Click a line, or **Space** (show) / **→ ←** (next / previous) — caught before the console's own keys, so a press acts once, and ignored while the editor or import window is open.
- **Jump buttons** (VERSE 1, PRE-CHORUS, CHORUS, BRIDGE…): go to the *next* start of that part after the live slide, wrapping round — "The Living Word" choruses are slides 5, 14, 19.
- **Previews**: *Strip over the camera* and *Full screen* monitors show the current slide exactly as the screens do.

### On the screens
- Strip (`ribbon/SongLyricsRibbonContent.tsx`), built after the church photo: up to three lines, **each lyric line on one row** (only lines of 55+ characters may wrap), line spacing 1.05, sized by the strip height or the longest line, whichever runs out first. With the **Church defaults** look (see BROADCAST_AND_PROJECTION.md → Looks), song strips use the church colours, toned down 2026-11-04 (deep magenta-purple #741d84 → violet #5a2093 → blue #174aa0, a soft shade at the bottom, corner glows at 40 %; white text contrast 8–10 : 1) — with bright 7 px gold lines top and bottom and the gold musical flanks (7 % wide each), whatever the Look. Full screen (`SongFullScreen.tsx`, projector + console monitors) is fitted with no low cap and lets long lines wrap. **One size per song** (since 2026-11-04): each live slide carries the whole song (`VerseItem.songSlides`), and `hooks/useSongCeiling.ts` measures every slide off-screen in the real font and passes the largest size at which all of them fit as the FitArea ceiling (`maxPx`) — so a two-line or one-line slide is drawn as big as the three-line slides, not bigger. Same on full screen. Measured at 1080p: "With every breath" 81 px on every slide (30 %), 87 px (35 %), 118 px full screen; "The Living Word" 71 px on every slide (30 % and 35 %), 110 px full screen. A song with a very wide line is a little smaller throughout; sizes can differ between songs, never between slides of one song.

### Storage
- The library is in **IndexedDB** (`services/songLibrary.ts`, database `rhemaverse_songs_db`), not localStorage (5 MB shared, would fill after a few thousand songs and then stop saving). Songs from the old `rhemaverse_worship_songs_library` / `rhemaverse_custom_songs` keys are moved across once (flag `rhemaverse_songs_in_db`), and the old keys removed.
- **Back up / Restore** under the list: the whole library as one `rhemaverse-songs-YYYY-MM-DD.json`; restoring adds the songs and replaces any with the same id.

---

## 📢 2. Church Announcements Deck

_Last updated: 2026-11-02 — simplified editor; previews show both screens._

Code: `components/AnnouncementsStudioPane.tsx`, text rules `utils/announcementText.ts`, strip `components/ribbon/AnnouncementRibbonContent.tsx`.

**What each field is for** (stored as `AnnouncementItem` in `data/sampleAnnouncements.ts`, saved in localStorage `rhemaverse_custom_announcements`):

| Editor box | Field | Shown on |
|---|---|---|
| Headline | `title` | Strip and full screen |
| What to say | `body` | Strip (read straight after the headline). On full screen only when no extras are filled, so a two-box announcement is never just a headline |
| *Full-screen slide extras* (folded, shows "n filled"): Date & time, Place, Points, Footer | `dateTime`, `venue`, `details[]`, `ctaOrContact` | Full screen only |

- **Empty "What to say"** → the strip builds the sentence from date and place (`stripSentence`: "comes up on … at …"), so nothing is typed twice. No sentence, date or place → the strip shows the headline + points + footer as rows.
- `subtitle` (old *Theme / Subtitle* box) was never shown on any screen; the box is removed, existing values are kept untouched in storage.
- **Panel**: the selected announcement shows a short header (headline, strip sentence, Edit / Delete) and two `ScreenMonitor` previews — *Strip over the camera (30% / 35%)* and *Full screen* — rendered by the same code as the screens.
- **Editor**: a live strip preview updates as you type.
- **Sizing**: the strip and the console monitors fit the text to the box (`FitArea`, `minPx` 5 on monitors, 12 on screens), so the previews never cut words off and match what is projected.
- Controls unchanged: PUSH LIVE (Space), ←/→ step (re-pushes while on air), Loop every 5–20 s.

---

## 💳 3. Giving & Bank Account Display System

Displaying accurate church bank accounts for tithes, offerings, and partnership seeds is a critical component of every service.

### What the screen shows (updated 2026-11-03)
### The offering plate (default in Ribbon mode since 2026-11-16)

In Ribbon mode an offering account shows as a **plate over the camera** (`ribbon/GivingPlate.tsx`), modelled on
the plate the church sees on the LoveWorld feed — not as a full-width strip:

- **Size and place:** 70 % of the screen width and **30 % of its height** (the user's choice, 2026-11-16), centred, on the bottom
  edge; the camera shows all round it. The same size at 30 % and 35 % (those buttons don't apply to it), and
  the Look picker doesn't recolour it. It is drawn inside the strip's own container (`LoveWorldRibbon` returns
  the plate instead of the strip), so the projector, /key, the console monitors and the form preview all get it.
- **Parts:** a white title tab ("TO GIVE USING BANK TRANSFER (NAIRA)", editable per account as `title`); a blue
  body in a gold band (one inline SVG, viewBox 1000 × 240, no picture file). **The left end is a bend**: from the
  bottom-left tip it sweeps up and round into the top edge, the gold thickest along it; the right end leans.
  13 real flags (`ribbon/FlagFan.tsx`) rise out of the bend: their poles start at the centre of the bend's
  arc (below the plate), and a clip-path (`#plate-above-bend`) hides whatever falls behind the plate.
- **Text:** "ACCOUNT NO:" in yellow with the number in white, the largest text, its digits spaced out so it is easy to copy down (`DIGIT_GAP` 0.24 em letter-spacing, never real spaces, so it cannot wrap; 59 px at 1080p, 39 px at 720p); below it
  ACCOUNT NAME and BANK in yellow with their values in white (30–37 px, shared size, wrap to two or three lines).
  Each zone is a `FitArea`, so long names shrink to fit.
- **Two accounts take turns** (10 s each, `PLATE_TURN_MS`), one on the plate at a time, nothing like "1/2" on
  screen. **The change-over is meant to be noticed:** the details fade out over the last half second of a turn
  (`FADE_OUT_MS`, keyframes `rv-plate-out`), the next account fades in rising slightly (`rv-plate-in`, 750 ms),
  and its number flashes gold for about a second before settling to white (`rv-plate-flash`). The plate, title
  and flags stay still, and one account alone never animates. Whose turn it is comes from the wall clock, so every screen changes together with no network message.
- **Flags:** flag-icons artwork (MIT, licence beside them) in `public/flags/`: au in br ca us de **ng** fr gb
  cm ke za gh, Nigeria in the centre. To change the countries edit `FLAGS` in `FlagFan.tsx` and add the SVG.
- **Full band still there:** the form's "On screen as: Plate / Full band" switch saves `style: 'band'` on the
  account, which brings back the strip described next. Full screen mode is unchanged either way.

### Espees accounts (added 2026-11-21)

Espees is LoveWorld's own digital currency: givers open the Espees app (LoveWorld App Store, signed in with
KingsChat) and enter the church's **Espees code** — a short merchant code such as GYLF or CEISM2 — instead of an
account number and bank. So an account has a type, `kind: 'bank' | 'espees'` (`data/sampleData.ts`):

- **Form:** "Type: Bank transfer / Espees" first. Espees asks for the account name (the church or ministry the code
  belongs to) and an **Espees code**, hides Bank, and saves `bankName: 'ESPEES APP'`, so the list, search, live
  text, full screen and full band all work unchanged. Switching type swaps the default title, but keeps a title the
  operator wrote.
- **Plate:** title "TO GIVE USING ESPEES", **ESPEES CODE:** in the account number's place (same spacing and gold
  flash), ACCOUNT NAME, and **PAY WITH: ESPEES APP** in the bank's place (`givingPlateLabels` in
  `utils/givingText.ts`). Two codes on one account take turns like two bank accounts.
- **Placeholder:** `DEFAULT_GIVING_ACCOUNTS` includes "CHRIST EMBASSY CENTRAL CHURCH 1" with code **CEXXXX**
  (`PLACEHOLDER_ESPEES_CODE`) until the church's real code is entered. A saved list made before Espees existed gets
  it once (flag `rhemaverse_espees_placeholder_added`); deleting it sticks.
- Bank and Espees accounts don't alternate with each other: each account is one or the other. Showing Naira and
  Espees together on one plate would need per-line types.

### The full band (`style: 'band'`)

Laid out like the church's own strip — three lines, nothing else (no card icon):

```
        TITHES, OFFERINGS, SPECIAL SEEDS, THANKSGIVING     ← account name, heavy white capitals
                    2 0 3 0 0 8 1 8 1 4                    ← account number, largest, heavy yellow
                       PARALLEX BANK                       ← bank, heavy white capitals
```

- **The account name is the top line.** There is no separate "purpose" any more. Accounts saved before this still show: if one has no account name, its old purpose is used (`givingTitle` in `utils/givingText.ts`), and saving it once from the editor moves it to the new shape.
- **Two accounts:** on the strip they sit side by side (the name is shown once on top when both share it, otherwise over each). On the full-screen slide they stack, so each number stays big.
- **Sizing:** the strip (`ribbon/GivingRibbonContent.tsx`) and the full-screen slide (`GivingFullScreen.tsx`, shared by the projector and the console's monitors) both use fit-to-box sizing. The number is never split across lines. Measured at 1080p: about 108 px at 30 % and 119–128 px at 35 % for one account, 101–104 px for two (two side by side are limited by the width). At 720p: 69 / 78 px. No low size cap: the strip height is the limit. The full screen is 133 px (one account) and 113 px (two).
- **Panel:** the selected account shows a header (name, number · bank, Edit, Delete) above two live monitors, *Strip over the camera* and *Full screen*, the same pictures the screens show. The editor asks for **Account name → Account number → Bank** (in screen order), plus an optional second account (its name can be left empty to reuse the first), with a live strip preview.

### Safety & SweetAlert2 Modals:
- **One-Click Clipboard Copy:** Church online streaming moderators can click the copy icon to instantly paste account numbers into YouTube Live or Facebook Live chats.
- **Safe Account Deletion:** Protected by luxury dark broadcast `confirmDestructiveAction` modals with full cancellation protection.

---

## 💾 4. Data Persistence & Local Storage Schema

All custom songs, edited announcements, and bank accounts are saved directly to the browser's persistent storage:

| Storage Key | Content | Format |
|---|---|---|
| IndexedDB `rhemaverse_songs_db` → `songs` | The worship song library (since 2026-11-04; the old `rhemaverse_custom_songs` / `rhemaverse_worship_songs_library` keys are moved here once) | `SongItem` rows |
| `rhemaverse_tonight_songs` | Songs starred for tonight's service | JSON array of song ids |
| `rhemaverse_custom_announcements` | Custom church announcement slides | JSON Array of `AnnouncementItem` |
| `rhemaverse_custom_giving_accounts` | Church banking & offering details | JSON Array of `GivingAccount` |
| `rv_bible_cache_v3_` | Fetched Scripture passages cache | Key-Value Object |

### Session Export & Backup:
- Operators can export the entire studio state to a JSON file at any time using **`Ctrl + S`** or via the **File ➔ Export Session** menu in the header.
- This file can be imported onto any backup laptop in seconds before service begins.

---

## 🎬 5. The Media board — videos, fliers, audio, live feed

_Last updated: 2026-11-02 — replaces the separate Video and Screen Covers sections (vMix-style)._

One left-dock icon (**Media**) for everything that fills the picture or plays to the sound desk. Code: `components/MediaBoardPane.tsx`, list `hooks/useMediaBoardItems.ts`, rules `services/mediaTake.ts`.

- **Tiles**, numbered like vMix inputs: media-server files in the order they were added (videos, fliers, audio), then this browser's own uploads and the built-in samples, then the **live feed**. Each tile: thumbnail, number, title, **Cut** (straight to the screens), **QP** (Quick Play, with the current transition), loop (videos/audio), **⋯** (volume, loop, *when it ends*, flier fit, add to playlist, delete) and a tick box. Orange ring = in Preview, red = on air.
- **Click a tile = Preview** (`state.mediaPreview`). A video in Preview is pre-loaded on every screen (see §7), so the take is instant.
- **Take Preview**: *Quick Play* (current transition), *Cut*, *Fade*, *Merge*, *Wipe*, *Stinger* — a button also becomes the chosen transition (one setting, shared with scripture). Lengths 0.3–1.2 s. **FTB** fades every screen to black (again to fade back; Esc stays an instant blackout). **Off air** takes the media off (back to the camera / strip).
- **One thing on air at a time**: a video replaces a flier or the live feed and vice versa, cross-fading. **B** stays the emergency cover over everything (last flier used).
- **Audio clips** (MP3, WAV, M4A, AAC, OGG): play on the console only, through the mixer's *Audio clips* channel to the sound desk; the screens don't change. Stored on the media server only (start it to add audio).
- **When a video ends** (per tile): *Stay on the last frame* (default — the operator presses Fade, as with vMix), *Take the Preview item*, or *Play the next playlist item*. Ending is recorded on the master player (`ProgramVideoPlayer`), so Play afterwards restarts from the beginning everywhere; after a mid-clip pause it resumes.
- **Playlist**: tick tiles → *Playlist (n)*, or ⋯ → *Add to playlist*. *Play list* takes the first item; videos play to their end, fliers stay up for the chosen seconds (5–30), then the next item is taken; optional loop; ends by itself or with *Stop list*. Runs from the console's automation (`hooks/useMediaAutomation.ts`) whatever panel is open. Run the service from **one** console: every console has a master player, and two would each advance the list.
- **On air box**: what's on, elapsed / remaining (from the master clock; the master records the clip's length once known), Play/Pause, Restart, and the audio clip with Stop.
- **Upload**: one button, several files at once, routed by type. **Delete**: ⋯ → Delete, or tick several → *Delete (n)*, with one confirmation; anything on air, in Preview or in the playlist is taken off first. The capture card for the zonal broadcast sits under the playlist (§ Live feed in BROADCAST_AND_PROJECTION).
- Gone with the merge: adding a video by pasted link (*+URL*) — upload the file instead.

### Storage

Uploaded media is stored in one of two places; the board's status line says which **before** uploading.

| Media server (`apps/server`) | Result |
|---|---|
| **Running** (`npm run dev:server`) | File is streamed to the media PC's disk: `apps/server/media/files/<id>.<ext>`, catalogue in `apps/server/media/library.json` (override the folder with `MEDIA_DIR`). Every screen on the network plays it from `http://<media-pc>:8080/media/<file>` with range requests, so seeking works. |
| **Not running** | Videos and fliers are saved in this browser's IndexedDB (`rhemaverse_media_db`); only screens opened in the same browser can play them. Audio needs the server. |

**API (media server):** `GET /api/media?kind=video|image|audio` · `POST /api/media?title=&category=` (raw file body, `Content-Type` = file type) · `DELETE /api/media/:id` · `GET /media/<file>`.
Accepted types: mp4, webm, ogg, mov; jpeg, png, webp, gif; mp3, wav, m4a, aac, ogg audio. Limits: 4 GB per video, 50 MB per image, 500 MB per audio clip, and 500 MB of disk is always left free. The server has **no authentication** — keep it on a trusted network.

**Ids decide where a file lives:** `srv-<uuid>` = media server, `vid-upload-*` / `cover-upload-*` = browser storage, anything else = sample or link. Shared state stores only the id and stored path (never a `blob:` URL); each screen resolves it via `hooks/useMediaSource.ts`. Uploads are decoded first: videos Chrome can't play are refused ("export as MP4 (H.264)"), audio it can't play ("save it as MP3"), fliers under 1280 px get a "low resolution" warning.

**History (fixed 2026-10-27):** the old `videoStorage.ts` / `coverStorage.ts` opened one IndexedDB database at different fixed versions, so uploads silently vanished after a reload. The current store never pins a version.

---

## 🛡️ 6. Fliers on screen

_Last updated: 2026-11-21_

A flier taken from the board (or by **B**) fills the **whole screen** on `/projector` and `/key`: it is the top layer (`z-40`) above video, camera, scripture and ribbon, cross-fading in and out with the transition. It does **not** appear on the OBS/vMix `/lower-third` feed — by design.

- **B** (anywhere in the console): on/off with the last flier used — an emergency cover that ignores the one-on-air rule.
- **Fit** per flier (⋯ on its tile; `components/CoverLayer.tsx`, so previews are exact): **Auto** (default — fliers near the screen's shape fill it; portrait / ultrawide are shown whole over a blurred, darkened copy), **Fill** (edge to edge, crops), **Whole** (always the whole flier over the blurred fill). No mode leaves black bars.

**History (fixed 2026-10-27):** the cover used `z-25`, not a Tailwind class, so scripture and video drew over it.

---

## 🔊 7. Video players, sound and sync

_Last updated: 2026-11-02_

**Two players per screen (`components/VideoDeck.tsx`)** — used by the console (`ProgramVideoPlayer`, hidden, with sound), `/projector`, `/key`, the Program monitor and the pastor's `/stage`:
- *on air* — synced to the shared state and the master clock;
- *standby* — the video in the board's Preview, loaded, paused on its first frame, invisible and silent;
- *leaving* — the outgoing video keeps playing while it fades out, then is removed.

Players are keyed by video, so a take turns the standby player into the on-air one — no reload, no black gap. The leaving player is worked out in the same render as the take (React derived state); computing it a moment later re-created it, which flashed its first frame. A seek to where the player already is is skipped (it made Chrome re-decode). Verified: the Preview video is pre-loaded on the switcher feed and the pastor's screen, starts ≈0.13 s after the take, the picture is never black during a fade, the outgoing video keeps playing, the console's sound cross-fades (outgoing falling while incoming rises), Cut is instant, FTB fades.

**Sound**: the console (*This console*, default ON) feeds the PA through the mixer (Audio tab); each projector screen has its own off-by-default switch (`/projector?audio=1`). The console's players use `crossOrigin="anonymous"` so the mixer hears them.

**Sync** (`hooks/useSyncedVideo.ts`): every output follows the state for play/pause/seek and corrects drift against the master clock — nothing under 0.04 s, proportional speed change above (±4 % with sound, ±10 % silent), a seek beyond 0.5 s / 0.25 s landing ahead by the output's learned seek delay. The clock travels on BroadcastChannel and over the network (`services/videoSync.ts`), timed on arrival from other computers. Outputs report their sound status; the console flags **BLOCKED** windows and echo (two outputs on the same computer with sound on).

---

## 📖 8. Rhapsody of Realities

_Last updated: 2026-11-02 — import from PDF / photo / pasted text; run-through on the strip._

Read with the whole congregation on the **strip** (30% / 35%) over the projected picture, so the reader stays visible. Code: `components/RhapsodyStudioPane.tsx` (panel), `components/RhapsodyEditor.tsx` (add / edit), `utils/rhapsodyImport.ts` (parser), `services/documentText.ts` (reading files), `data/sampleRhapsody.ts` (`getRhapsodySlides`), `components/ribbon/RhapsodyRibbonContent.tsx` (strip). Saved in localStorage `rhemaverse_rhapsody_articles`.

**The run-through** (`getRhapsodySlides`), in the order the page is read: *Title & scripture* (the day's title + opening scripture reference as the amber line, the verse words below) → the message reading by reading → PRAYER / CONFESSION → Further study → Reading plan. A paragraph longer than the strip comfortably holds (~200 characters, `splitIntoReadings`) is split at sentence ends into 2a, 2b…; message readings carry no label, just the words. The strip text is fitted to the box (`FitArea`), never cut off — at 1080p the smallest reading of the sample day is 49 px.

- **Click a row**, or **Space** (show the current row) / **→ ←** (next / previous, shown at once). These keys are caught before the console's own (which step Bible verses), and do nothing while the editor is open. The console's global → / ← also no longer try to step a Rhapsody or giving slide as if it were a Bible verse.
- **Scripture chips** under the run-through: every reference in the opening scripture, message, prayer and further study (`findScriptureRefs`, book names matched even when misread); a tap shows that verse from the Bibles on this computer in the console's translation.
- Today's devotional opens by itself and is marked **TODAY**; the list is newest first. The display date ("MONDAY 2ND NOVEMBER 2026") is made from the date — no second date box.

**Adding a devotional** (*Add*): drop / choose a **PDF** or **photo** (a screenshot of a WhatsApp status works), **paste** the text from the Rhapsody app or website, or *type it in*. What was read fills the review form (date, title, opening scripture + words, message with a blank line between paragraphs and a live "n paragraphs · n on the strip" count, prayer / confession switch, further study `;`-separated, 1-year / 2-year plans). A new devotional for a date that already has one replaces it (the form says so).

- **Parser** (`parseRhapsodyText`): headings PRAYER / CONFESSION / FURTHER STUDY / 1-YEAR / 2-YEAR BIBLE READING PLAN (OCR variants like "1-VEAR"); the day line ("MONDAY 2") gives the date — the nearest Monday the 2nd to today, or the stated month/year; title = the capitalised line(s) after it; the opening scripture runs to its "(Book c:v)". Pasted text with one paragraph per line, or hard-wrapped text with blank lines, both work; a paragraph cut by a page / column break is joined back. **Several day lines (a monthly PDF) = several devotionals**: a list with tick boxes, days already saved unticked.
- **Photo fixes**: references repaired ("John 14 20" → "John 14:20", "1 Connthians" → "1 Corinthians"), common misreads ("Chnst", "|" for I, "1s"), specks from the picture / QR code dropped. The review form warns that photo text needs checking — the large first letter of the message in particular is often misread.

**Reading files** (`services/documentText.ts`), all offline:
- **PDF**: pdf.js extracts the text, rebuilding lines and paragraph breaks (indent or a gap); a scanned page (no text inside) is drawn and read like a photo.
- **Photo**: Tesseract OCR. The photo is enlarged, light backgrounds (highlighter, the grey scripture box) turned white, and a two-page spread split at the gap down the middle so lines don't run across. The user's 754 × 730 WhatsApp spread reads in ~6–20 s; all parts are found; a few words need correcting.
- The tools live in `public/vendor/` (~16 MB: `pdf/`, `ocr/` core, worker and English data), loaded only when a file is imported. `npm run import-tools:fetch` (apps/web, `scripts/fetch-import-tools.mjs`) re-copies them at pinned versions (tesseract.js 7.0.0, pdfjs-dist 5.4.394, @tesseract.js-data/eng 1.0.0) from a temporary install — they are not npm dependencies of the web app, because this workspace's `npm install` currently fails (`npm ls` errors on the existing tree).

## Target giving (rebuilt 2026-11-21)

A campaign (`PledgeCampaign`: title, goal, currency, mode, pledges, `showNames`) run from the **Target Giving**
tab of the service-tools strip (`TargetGivingShelf.tsx`) and projected on the strip or full screen.

- **Strip** (`ribbon/TargetGivingRibbonContent.tsx`): the title; the headline in gold — **BALANCE** (countdown
  mode) or **RAISED** (progress mode); a gold progress bar with "RAISED · % · GOAL" (or "% · GOAL · BALANCE").
  The bold rounded font like every other strip; no round icon (only the timer keeps it). The old red
  "REMAINING DEFICIT" in a code font is gone.
- **Full screen** (`TargetGivingFullScreen.tsx`, also in the console's small monitors): title; a gold progress
  ring with the % beside the headline figure; RAISED / GOAL / PLEDGES once each; the latest pledges along the
  bottom (5, or 3 when names are shown, long names cut with "…"). Sized in container units over the chosen look.
- **Live moments** (`hooks/useTargetMoments.ts`): each new pledge counts the figure over ~1.5 s
  (`useCountTo`), and shows "+₦20,000,000 · PASTOR ADE" for 4 s (in the title's place on the strip, under the
  figure on full screen). Reaching the target sweeps gold light across the screen and shows **TARGET REACHED!**
  for 6 s, then **ABOVE TARGET +₦X**. A screen opened later doesn't replay an old pledge or the celebration.
- **Names on screen are off by default** ("Show names on screen" in the Pledges list): some givers prefer not to
  be named. Off, the screens show the amount only; names stay in the console and the CSV export.
- **Preview before going live:** **Preview Strip** / **Preview Full** put the tracker in the console's Preview monitor only (the screens keep what they show). Pledges, goal and mode changes update it there too. **Go Live** (or Space) puts it on the screens in the previewed mode: the staged item carries `goLiveAs` (on `VerseItem`), which Go Live applies as `displayMode`; anything else in Preview goes live in the current mode as before. **Project Fullscreen / Project Ribbon** still go straight to the screens (and take a waiting tracker out of Preview).
- **Console:** **Pledges (N)** lists every pledge newest first, each with a remove button (with a confirmation);
  the list floats above the whole console (opened inside the bottom bar it was covered by the panel above it).
  **Ctrl+Z** undoes the last pledge only when you are not typing in a box (it used to delete a pledge while you
  corrected a name). **Clear All (Start Afresh)** clears the pledges but keeps the name and goal.
