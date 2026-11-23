# RhemaVerse 📖⚡
> **Real-time Voice-Activated Scripture Presentation & Broadcast System**
> Built for Christ Embassy and modern church media teams.

## 🚀 Overview
RhemaVerse listens to the pulpit audio stream in real-time, transcribes the spoken sermon, extracts biblical citations with conversational intelligence, and automatically cues the scriptures on the auditorium LED screens, projectors, and OBS/vMix live streams.

### Architecture Highlights
- **Apps & Packages Monorepo**:
  - `apps/web`: High-performance React 19 + Vite + Tailwind studio console, /projector output, and /lower-third alpha overlay.
  - `apps/server`: Node.js WebSocket gateway with Deepgram Nova-3 live speech recognition and in-memory multi-translation Bible DB.
  - `packages/shared`: Shared TypeScript interfaces and contracts.

### Quick Start
```bash
# 1. Install dependencies
npm install

# 2. Run the Web Studio console
npm run dev

# 3. In a second terminal: the gateway + media server (port 8080).
#    Needed for uploaded videos/fliers to play on other screens; without it they stay in this browser.
npm run dev:server
```
