# 🎙️ Speech Recognition & Scripture NLP Engine Architecture

This document details the speech-to-text pipeline, natural language processing (NLP), and Bible passage detection engine powering **RhemaVerse**.

---

## 🏗️ 1. High-Level Speech Pipeline

```
       [ Pastor's Microphone / Sound Board ]
                         │
                         ▼
        [ Web Audio API: AudioContext & Analyser ]
                         │
        ┌────────────────┴────────────────┐
        ▼                                 ▼
[ Web Speech API (Online) ]      [ Whisper AI (Offline Wasm) ]
(Ultra-Low Latency < 200ms)      (Transformers.js / Xenova Tiny)
        │                                 │
        └────────────────┬────────────────┘
                         ▼
               [ Raw Transcript Stream ]
                         │
                         ▼
        [ Sliding-Window Transcript Buffer (500 words) ]
                         │
                         ▼
       [ Scripture NLP & Phonetic Regex Engine ]
                         │
        ┌────────────────┴────────────────┐
        ▼                                 ▼
 [ Bible Citation Found ]        [ Translation Cue Found ]
 (e.g., "1 Corinthians 13:4")    (e.g., "Amplified Version")
        │                                 │
        └────────────────┬────────────────┘
                         ▼
             [ Scripture Resolver Cache ]
                         │
                         ▼
       [ Auto-Live Projection / Detection Queue ]
```

---

## ⚡ 2. Dual-Engine Speech-to-Text Architecture

RhemaVerse implements a dual-engine architecture offering both speed and offline resilience:

### A. Web Speech API (Primary Online Engine)
- **Engine:** Browser-native `webkitSpeechRecognition` / `SpeechRecognition`.
- **Latency:** **< 200 ms** between speech and text token delivery.
- **Continuous Mode:** Configured with `continuous: true` and `interimResults: true`.
- **Auto-Recovery:** Built-in keepalive watchdog automatically restarts the recognizer if silence or network timeout drops the stream during a lengthy church service.
- **Hears the selected input** _(fixed 2026-10-28)_: the recognizer is started with the selected device's track (`recognition.start(track)`, supported by current Chrome). Before this, cloud speech always heard **Windows' default microphone**, while the input picker (added 3 Oct) only fed the level meter and Whisper — so choosing a mixer/USB input made the meter look right while Google heard the laptop's built-in mic. Support is detected once (`cloudCanUseSelectedMic`); on an older Chrome the mic menu warns that cloud speech hears the Windows default.
- **Network resilience:** a `network` error retries cloud 3 times (1 s, 2 s, 4 s, shown as **RECONNECTING**) before offline AI takes over (**WEAK NETWORK · OFFLINE AI**). While on fallback, cloud is retried every 20 s and immediately on the browser's `online` event; offline AI keeps transcribing until cloud returns its first words, so nothing is lost in the hand-over. (Previously one `network` error switched to Whisper for the rest of the session.)
- **Speech status** (`speechStatus` from `useRealAudioRecognition`, badge in the header transcript pill, full text at the top of the speech-engine menu): `live`, `slow` (browser reports 2g/3g), `no-words` (level meter shows sound but no words for 8 s+), `reconnecting`, `fallback`, `offline`. The old `networkMonitor` only knew online/offline and its latency values were constants.
- **Language:** *Speech language* in the speech-engine menu — English (US) default, English (Nigeria) `en-NG`, English (UK). Saved per computer (`rv_speech_lang`).
- **Clean mixer feed** (mic menu): turns off echo cancellation, noise suppression and auto-gain for mixer / switcher / audio-interface feeds, which that laptop-mic processing damages. Saved per computer (`rv_clean_audio_feed`); applies to both engines.
- Switching mic, language or engine stops the old recognizer with its handlers detached first — previously its restart watchdog revived it, leaving two recognizers (one on the old input) feeding duplicate transcripts.

### B. Whisper AI Web Worker (Offline / Private Mode)
- **Engine:** Quantized ONNX WebAssembly model running directly in a browser Web Worker via `@xenova/transformers`.
- **Privacy & Reliability:** 100% offline; requires zero internet connection once cached locally. Ideal for camp meetings or locations with intermittent church Wi-Fi.
- **Model Size:** Whisper Tiny (quantized ~39MB), optimized for CPU thread execution.

---

## 🧠 3. Scripture NLP & Phonetic Parsing Algorithm

Church sermons feature natural, colloquial speech patterns rather than clean text input. The scripture parser in `apps/server/src/parser/scriptureNlp.ts` and `apps/web/src/utils/` solves this through a multi-pass regex and normalization pipeline:

### 1. Spoken Number & Word Normalization
Before regex matching, spoken numerals are normalized:
- *"First Corinthians"* ➔ `"1 Corinthians"`
- *"Second Timothy"* ➔ `"2 Timothy"`
- *"Psalm twenty three verse one"* ➔ `"Psalm 23:1"`
- *"Chapter three from verse sixteen"* ➔ `"Chapter 3:16"`

### 2. Comprehensive Book Aliasing & Phonetic Slang
Pastors often use abbreviated or colloquial names for Bible books. The NLP dictionary maps all common variants:

```typescript
const BOOK_ALIASES: Record<string, string> = {
  'gen': 'Genesis',
  'deut': 'Deuteronomy',
  '1 sam': '1 Samuel',
  'ps': 'Psalms',
  'psalm': 'Psalms',
  'prov': 'Proverbs',
  'eccl': 'Ecclesiastes',
  'sos': 'Song of Solomon',
  'matt': 'Matthew',
  'rom': 'Romans',
  '1 cor': '1 Corinthians',
  'phil': 'Philippians',
  'col': 'Colossians',
  'heb': 'Hebrews',
  'rev': 'Revelation',
  // ... over 250 aliases mapped
};
```

### 3. Contextual Sliding Window Buffer
Pastors rarely speak a reference in a single breath. For example:
> *"Turn your Bibles with me this morning... [pause]... to the book of Ephesians... [pause]... chapter two, and we'll read verse eight."*

RhemaVerse maintains a **sliding window of the last 500 words of spoken audio**. The NLP engine continually passes this buffer through stateful regex patterns to stitch disconnected tokens into a valid citation: `Ephesians 2:8`.

---

## 🗣️ 4. Translation & Directive Cue Detection

The NLP engine actively monitors the sermon for spoken directives:

### Bible Translation Switching
When the preacher says:
- *"Let's read this in the Amplified..."* ➔ Switches active translation to **AMP**.
- *"The Message translation puts it this way..."* ➔ Switches to **MSG**.
- *"In the King James..."* ➔ Switches to **KJV**.
- *"New International Version..."* ➔ Switches to **NIV**.

### Pastor Intent Triggers
Certain phrases raise the confidence score of scripture citations:
- *"Turn your Bibles to..."*
- *"Open your Bible at..."*
- *"Look at verse..."*
- *"As it is written in..."*
- *"The Word of God says in..."*

---

## 🚀 5. Auto-Live vs. Manual Production Modes

Operators can toggle between two operating philosophies via the Studio Header:

| Mode | Behavior | Ideal Church Environment |
|---|---|---|
| **AUTO LIVE** | Immediately projects detected scriptures to the Lower-Third/Projector without operator interaction. | Small media teams, solo pastor broadcasts, or hands-free tech desks. |
| **MANUAL / QUEUED** | Detected scriptures appear in the **Live Detected Scriptures** queue with an emerald badge. The operator clicks **"PROJECT"** or presses `Enter` to approve. | High-production broadcasts requiring human editorial review before air. |

---

## ⏱️ 6. Auto-Dismiss Safety Guard

To prevent scripture lower-thirds from remaining stuck on air when the preacher moves on to a personal story or prayer:
- RhemaVerse includes a configurable **Auto-Dismiss Timer** (options: `Disabled`, `15s`, `30s`, `45s`, `60s`).
- Once a verse has been on air for the duration, the ribbon smoothly plays its CSS exit transition and clears the live output.
- Any manual click on a new scripture, lyric, or announcement resets the timer immediately.
