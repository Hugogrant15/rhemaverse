# CONGREGATION MEMBER COMPANION & SAAS MONETIZATION ROADMAP

> **Status:** Future Implementation Roadmap  
> **Target Module:** Member Live Companion (`/live` PWA) & Multi-Tenant SaaS Licensing  
> **Benchmark Reference:** ScriptureCue & Next-Gen Church Engagement Platforms  

---

## 1. Executive Summary & Vision

RhemaVerse currently powers three primary broadcast surfaces from the church media desk:
1. **Auditorium Projector / LED Wall** (`/projector`)
2. **Confidence Stage Display** for the Pastor & Worship Leader (`/stage`)
3. **Transparent Broadcast Straps** for OBS Studio / vMix Live Streams (`/lower-third`)

This roadmap defines the **4th output surface**: **The Congregation Live Companion App** (`/live`).

Instead of the congregation remaining passive listeners, RhemaVerse transforms every smartphone in the sanctuary into an interactive, real-time Bible, worship hymnal, and sermon notebook—**without requiring any app store downloads**.

```
                           [ Pastor at Pulpit / Choir ]
                                        │
                                        ▼ (Clean Audio Feed)
                     [ RhemaVerse Engine & Media Studio ]
                                        │
     ┌──────────────────┬───────────────┴───────────────┬──────────────────┐
     ▼                  ▼                               ▼                  ▼
[ LED Screen ]   [ Stage Monitor ]              [ OBS / vMix ]      [ WebSocket Relay ]
  /projector        /stage                         /lower-third            │
 (Auditorium)    (Confidence TV)                 (Broadcast Stream)        ▼
                                                                [ Congregation Phones ]
                                                                (rhemaverse.app/live)
                                                                • Live Verse Sync
                                                                • Worship Stanzas
                                                                • Interactive Notes
                                                                • Multilingual Audio
```

---

## 2. Competitive Edge: RhemaVerse vs. ScriptureCue

| Feature | ScriptureCue | RhemaVerse (This Roadmap) |
| :--- | :---: | :---: |
| **Pew Member App (`/live`)** | Yes | **Yes (PWA via QR Code)** |
| **Offline Independence** | ❌ Fails if Wi-Fi drops | **✅ 100% Offline 31,102 KJV Fail-Safe Engine** |
| **Auditorium Projector Output** | Basic Web Window | **✅ Dual-Monitor Hardware Kiosk (F11 / HDMI 2)** |
| **vMix / OBS Integration** | Basic Overlays | **✅ 100% Native Alpha-Transparent Straps** |
| **Stage Confidence Display** | ❌ None | **✅ Dedicated Stage Prompter & Clock (`/stage`)** |
| **Countdown Studio & Date** | ❌ None | **✅ Studio Red Timer + Wall-Clock Live Date** |
| **Live Pledges & Target Giving** | ❌ None | **✅ Real-Time Giving Thermometer & QR Codes** |
| **Multi-Translation Switching** | Cloud Only | **✅ Hybrid (Instant Offline KJV + Online Cloud)** |

---

## 3. Core Features of the Congregation Member App (`/live`)

### 3.1. Zero-Download PWA Onboarding (QR Code Scan)
- **Problem:** Congregants will not download a 100 MB native app from Google Play or Apple App Store during a church service.
- **Solution:** A clean QR code appears on the auditorium screens during the pre-service countdown:
  > *"Scan with your camera to follow the sermon live on your phone."*
- Scanning opens `https://[church-domain].rhemaverse.app/live` instantly in Mobile Safari or Chrome.

### 3.2. Live Scripture Stream & Sermon Timeline
- **Instant Verse Pop-up:** The moment the preacher speaks or the operator projects a verse (e.g. *Romans 8:28*), the scripture card automatically appears on every member’s phone.
- **Translation Picker:** Members can switch between their preferred translation (KJV, NIV, AMP, NLT, Twi, Yoruba) on their individual device without affecting the church projector.
- **Chronological History:** A scrollable session feed lets members review every passage cited earlier in the message (*"Earlier in this service: Genesis 1:1, Psalm 23:1, John 3:16"*).

### 3.3. Synchronized Worship Lyric Follow-Along ("Now Singing")
- During praise and worship, the phone switches into **Worship Mode**.
- Displays the current song title, author, and synchronized stanza.
- Perfect for members sitting in overflow rooms or balcony blind spots who cannot clearly see the main projection screens.

### 3.4. Tap-to-Note Digital Sermon Notebook
- Members tap any verse card to write personal notes directly underneath it.
- **1-Tap Save & Export:**
  - Export sermon notes to clean PDF.
  - Email notes to self.
  - Sync to Apple Notes or Google Keep.
- Eliminates lost paper notes and drives active engagement with the Word.

### 3.5. Digital Church Bulletins & Targeted In-Service Announcements
- When the media operator triggers an announcement slide (e.g. *Midweek Service, Youth Camp, Building Fund*), an interactive announcement banner is pushed to member phones.
- Includes direct action buttons: `Register Now`, `Add to Calendar`, or `Give Online`.

### 3.6. Real-Time Multilingual Translation & Audio Assist
- For international visitors or multi-ethnic assemblies:
  - Streams the preacher's voice transcript translated in real-time into French, Spanish, Portuguese, Twi, Yoruba, Igbo, or Swahili.
  - Members plug in headphones and listen to synthesized real-time voice translation.

---

## 4. Multi-Tenant SaaS Licensing & Pricing Tiers

If RhemaVerse is commercialized or distributed as a hosted platform for churches, this tier structure balances affordability for church plants with high value for mega-churches:

```
┌─────────────────────────────────┐   ┌─────────────────────────────────┐   ┌─────────────────────────────────┐
│          STARTER                │   │             PRO                 │   │          ENTERPRISE             │
│    (Plants & Small Churches)    │   │    (Growing / Mid-Sized)        │   │  (Mega-Churches / Multi-Campus) │
├─────────────────────────────────┤   ├─────────────────────────────────┤   ├─────────────────────────────────┤
│ • Offline Voice AI Detection    │   │ • Everything in Starter, plus:  │   │ • Everything in Pro, plus:      │
│ • Projector & Stage Displays    │   │ • Up to 500 Live Phone Members  │   │ • UNLIMITED Phone Members       │
│ • Transparent vMix / OBS Ribbon │   │ • 3 Operator Seats (AV, Choir)  │   │ • Unlimited Operator Seats      │
│ • 1 Operator Seat               │   │ • Custom Church Branding & Logo │   │ • Multi-Campus Session Sync     │
│ • Up to 100 Live Phone Members  │   │ • Target Giving & Live Pledges  │   │ • Live Multilingual Translation │
│ • 30-Day Sermon History         │   │ • 1-Year Session History        │   │ • Dedicated Priority Support    │
│ • Standard Email Support        │   │ • Priority Support & Updates    │   │ • Custom Domain (live.church.org)│
└─────────────────────────────────┘   └─────────────────────────────────┘   └─────────────────────────────────┘
```

### Key Pricing Gating Levers
1. **Concurrent Member Connections:**  
   - Free/Starter: Capped at 100 connected devices per service.  
   - Pro: 500 connected devices.  
   - Enterprise: Unlimited.
2. **Operator Seats:**  
   - 1 Seat (Media operator only) vs. 3 Seats (FOH AV Lead, Choir Music Director, Stream Tech) vs. Unlimited.
3. **White-Label Custom Branding:**  
   - Custom church logo, custom brand palette, and custom vanity domain (`live.mychurch.org`).
4. **Cloud Archive Retention:**  
   - 30 days vs. 365 days vs. Forever.

---

## 5. Technical Implementation Architecture

### 5.1. Directory Structure Additions
```
apps/web/src/
├── pages/
│   └── MemberApp.tsx                 # Responsive mobile view (/live)
├── components/member/
│   ├── MemberHeader.tsx              # Church branding & live status pill
│   ├── MemberScriptureCard.tsx       # Real-time active verse display
│   ├── MemberLyricsCard.tsx          # Real-time hymn/worship stanza
│   ├── MemberHistoryTimeline.tsx     # Session scripture chronology
│   ├── MemberNotesModal.tsx          # Personal notebook & PDF export
│   └── MemberTranslationSelector.tsx # Per-member Bible translation switch
apps/server/src/
├── realtime/
│   ├── memberRoomManager.ts          # Church room connection limiter & stats
│   └── sessionArchiveService.ts      # Sermon session history persister
```

### 5.2. WebSocket Protocol Schema

#### Server -> Member Device Event (`MEMBER_SESSION_SYNC`)
```typescript
interface MemberSessionPayload {
  churchId: string;
  churchName: string;
  branding: {
    logoUrl?: string;
    primaryColor: string;
    accentColor: string;
  };
  liveState: {
    mode: 'scripture' | 'song' | 'announcement' | 'idle';
    activeVerse?: {
      book: string;
      chapter: number;
      verse: number;
      translation: string;
      text: string;
    };
    activeSong?: {
      title: string;
      currentStanza: string;
    };
    activeAnnouncement?: {
      title: string;
      body: string;
      actionUrl?: string;
    };
  };
  sessionHistory: Array<{
    id: string;
    timestamp: number;
    reference: string;
    text: string;
  }>;
}
```

#### Member Device -> Server Event (`MEMBER_HEARTBEAT`)
```typescript
interface MemberHeartbeatPayload {
  churchId: string;
  deviceFingerprint: string;
  connectedAt: number;
}
```

---

## 6. Implementation Milestones

1. **Phase 1: The `/live` Route Prototype**  
   - Scaffold mobile layout in React with dark mode optimized for AMOLED smartphone screens.  
   - Hook into local WebSocket/BroadcastChannel to test real-time verse syncing on a connected phone.
2. **Phase 2: Member Verse History & Local Note-Taking**  
   - Implement `localStorage`-backed sermon notes drawer with PDF export via `jspdf`.  
   - Add chronological timeline of cited verses.
3. **Phase 3: QR Code Generator & Church Settings**  
   - Add a "Share with Congregation" modal in the operator dashboard that generates a dynamic QR code for projection.  
   - Add Church Name, Logo, and Accent Color customizer in [SettingsModal.tsx](file:///c:/Users/Hp/Desktop/rhemaverse/apps/web/src/components/SettingsModal.tsx).
4. **Phase 4: Cloud Multi-Tenancy & Licensing Gateway**  
   - Multi-room routing in `apps/server` supporting concurrent church accounts and subscription tier enforcement.
