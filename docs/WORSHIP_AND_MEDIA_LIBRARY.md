# 🎵 Worship Library, Announcements & Giving Architecture

This document outlines the lyrics management engine, church announcements deck, and giving/tithes display modules in **RhemaVerse**.

---

## 🎶 1. Worship & Praise Lyrics Architecture

The worship module (`apps/web/src/components/MusicStudioPane.tsx`) is designed for fast-paced church praise and worship sessions where the worship leader may jump spontaneously between verses, choruses, and bridges.

### Core Capabilities:
- **Instant Search & Filter:** Instant fuzzy search across song titles, artists, and lyrics.
- **Smart Slide Chunking:** Long songs are automatically split into 2-to-4 line presentation slides to prevent overwhelming the lower-third banner.
- **On-Air Clean Mode (Header Stripping):**  
  In the operator's studio, sections are clearly labeled with badges like `[VERSE 1]`, `[CHORUS]`, `[BRIDGE]`. When pushed live to the broadcast or projector, the engine **strips all metadata labels** so only pure, readable lyrics appear on screen.
- **Song Editor & Deletion:**
  - Integrated modal allows adding new songs or updating lyrics on the fly.
  - Deletions are protected by **SweetAlert2** broadcast-styled confirmation dialogs to prevent accidental deletion during live services.

---

## 📢 2. Church Announcements Deck

The announcements module (`apps/web/src/components/AnnouncementsStudioPane.tsx`) organizes upcoming church conferences, departmental meetings, and special services.

### Announcement Properties:
```typescript
interface AnnouncementItem {
  id: string;
  title: string;
  category: string;       // e.g. "SPECIAL EVENT", "HEALING SERVICE", "YOUTH"
  dateInfo: string;       // e.g. "Sunday, 15th October | 8:00 AM"
  location?: string;      // e.g. "Main Sanctuary & Online"
  description: string;
  bulletPoints?: string[];// Key bullet points displayed on lower-third
}
```

### Studio Controls:
- **Project to Air:** One-click projection pushes the announcement card to the lower-third ribbon.
- **Cycle Through Slides:** Use keyboard arrows (`[` and `]`) or screen buttons to step through service highlights.
- **Custom Add/Edit:** Modals for creating new announcements or tweaking dates.

---

## 💳 3. Giving & Bank Account Display System

Displaying accurate church bank accounts for tithes, offerings, and partnership seeds is a critical component of every service.

### Dual-Account Architecture:
Many churches accept offerings across multiple banking channels (e.g. Local Currency Account + Foreign/USD Account, or Zenith Bank + GTBank). RhemaVerse natively supports dual-account layouts:

```
┌─────────────────────────────────────────────────────────────┐
│ 💳 GIVING & PARTNERSHIP: TITHES & OFFERINGS                 │
├──────────────────────────────┬──────────────────────────────┤
│ PRIMARY ACCOUNT              │ SECONDARY / DOMICILIARY      │
│ Bank: Zenith Bank            │ Bank: Guaranty Trust Bank    │
│ Number: 1012345678           │ Number: 0123456789 (USD)     │
│ Name: Rhema Global Church    │ Name: Rhema Global Missions  │
└──────────────────────────────┴──────────────────────────────┘
```

### Safety & SweetAlert2 Modals:
- **One-Click Clipboard Copy:** Church online streaming moderators can click the copy icon to instantly paste account numbers into YouTube Live or Facebook Live chats.
- **Safe Account Deletion:** Protected by luxury dark broadcast `confirmDestructiveAction` modals with full cancellation protection.

---

## 💾 4. Data Persistence & Local Storage Schema

All custom songs, edited announcements, and bank accounts are saved directly to the browser's persistent storage:

| Storage Key | Content | Format |
|---|---|---|
| `rhemaverse_custom_songs` | User-added praise & worship songs | JSON Array of `Song` |
| `rhemaverse_custom_announcements` | Custom church announcement slides | JSON Array of `AnnouncementItem` |
| `rhemaverse_custom_giving_accounts` | Church banking & offering details | JSON Array of `GivingAccount` |
| `rv_bible_cache_v3_` | Fetched Scripture passages cache | Key-Value Object |

### Session Export & Backup:
- Operators can export the entire studio state to a JSON file at any time using **`Ctrl + S`** or via the **File ➔ Export Session** menu in the header.
- This file can be imported onto any backup laptop in seconds before service begins.
