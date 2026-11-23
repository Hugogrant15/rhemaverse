// Keeps every RhemaVerse window in step — on this computer (BroadcastChannel, instant) and on other
// computers on the church network (WebSocket through apps/server, a few ms). One connection per window.
//
// Every state update carries {from, seq}: the window it came from and that window's running number.
// A window on this computer gets each update twice (BroadcastChannel, then the network); the second copy
// is older-or-equal and is dropped, so a slow duplicate can never roll a screen back to an old verse.
//
// A window that joins (or reconnects) asks for the current state; only consoles answer, and the answer (a
// "snapshot") is used only by a window that hasn't heard from that console yet. A screen that was asleep
// never pushes its old state onto anyone, and a snapshot taken a split second before a Go Live can't roll
// screens that already have the newer verse back.

const SYNC_CHANNEL = 'rhemaverse_sync';

/**
 * Which service this window follows. Everyone is in "main" unless the address says otherwise
 * (`?room=rehearsal` practises without touching the live service; windows opened from it inherit the room
 * through sessionStorage). Browsers driven by test automation always get their own room, so automated tests
 * can never change a real service's screens.
 */
function syncRoom(): string {
  try {
    const fromAddress = new URLSearchParams(window.location.search).get('room');
    if (fromAddress) {
      sessionStorage.setItem('rv_sync_room', fromAddress);
      return fromAddress;
    }
    const inherited = sessionStorage.getItem('rv_sync_room');
    if (inherited) return inherited;
  } catch {}
  return navigator.webdriver ? 'automated-test' : 'main';
}
const ROOM = syncRoom();
const RECONNECT_MS = [1000, 2000, 5000];

type StatePayload = Record<string, unknown> & { timerTargetTimestamp?: number | null };
type StateListener = (payload: StatePayload) => void;
type ChannelListener = (data: unknown) => void;

interface Stamp {
  from: string;
  seq: number;
}

const WINDOW_ID = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
let seq = 0;
const lastSeen = new Map<string, number>();
const stateListeners = new Set<StateListener>();
const channelListeners = new Map<string, Set<ChannelListener>>();
let stateProvider: (() => StatePayload) | null = null;
let ws: WebSocket | null = null;
let attempts = 0;
let started = false;
let local: BroadcastChannel | null = null;
const statusListeners = new Set<() => void>();

/** Drops a copy we've already applied (same window, same or older number). Unstamped messages pass. */
function fresh(stamp: Partial<Stamp>): boolean {
  if (!stamp.from || typeof stamp.seq !== 'number') return true;
  const last = lastSeen.get(stamp.from) ?? 0;
  if (stamp.seq <= last) return false;
  lastSeen.set(stamp.from, stamp.seq);
  return true;
}

function deliverState(payload: StatePayload) {
  stateListeners.forEach((fn) => fn(payload));
}

function connect() {
  try {
    ws = new WebSocket(`ws://${window.location.hostname || 'localhost'}:8080/?room=${encodeURIComponent(ROOM)}`);
  } catch {
    ws = null;
    return;
  }
  ws.onopen = () => {
    attempts = 0;
    statusListeners.forEach((fn) => fn());
    // Catch up: ask the console for the current state; a console (re)joining offers a snapshot to any
    // window that hasn't heard from it yet
    send({ type: 'REQUEST_STATE', from: WINDOW_ID });
    if (stateProvider) sendSnapshot('*');
  };
  ws.onmessage = (event) => {
    let data: { type?: string; payload?: StatePayload; from?: string; seq?: number; sentAt?: number; channel?: string; snapshotFor?: string };
    try {
      data = JSON.parse(event.data as string);
    } catch {
      return;
    }
    if (data.type === 'UPDATE_STATE' && data.payload) {
      if (data.snapshotFor) {
        // A snapshot: only for the window that asked, and only before any live update from that console
        if (data.snapshotFor !== '*' && data.snapshotFor !== WINDOW_ID) return;
        if (!data.from || lastSeen.has(data.from)) return;
        lastSeen.set(data.from, 0);
      } else if (!fresh(data)) return;
      const payload = { ...data.payload };
      // The countdown's end time comes from the sender's clock; move it onto ours (laptop clocks differ)
      if (typeof payload.timerTargetTimestamp === 'number' && typeof data.sentAt === 'number') {
        payload.timerTargetTimestamp += Date.now() - data.sentAt;
      }
      deliverState(payload);
    } else if (data.type === 'REQUEST_STATE') {
      if (stateProvider && data.from) sendSnapshot(data.from);
    } else if (data.type === 'CHANNEL' && data.channel) {
      channelListeners.get(data.channel)?.forEach((fn) => fn(data.payload));
    }
  };
  ws.onclose = () => {
    ws = null;
    statusListeners.forEach((fn) => fn());
    const delay = RECONNECT_MS[Math.min(attempts, RECONNECT_MS.length - 1)];
    attempts += 1;
    setTimeout(connect, delay);
  };
  ws.onerror = () => {
    // onclose follows and schedules the retry; the server not running is normal on a single laptop
  };
}

function start() {
  if (started) return;
  started = true;
  try {
    local = new BroadcastChannel(SYNC_CHANNEL);
    local.onmessage = (event) => {
      const data = event.data as { type?: string; payload?: StatePayload; from?: string; seq?: number };
      if (data?.type === 'UPDATE_STATE' && data.payload && fresh(data)) deliverState(data.payload);
    };
  } catch {
    local = null;
  }
  connect();
}

function send(message: object) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(message));
    } catch {}
  }
}

/** Every useStudioState instance listens here for updates made in other windows / on other computers */
export function subscribeState(fn: StateListener): () => void {
  start();
  stateListeners.add(fn);
  return () => stateListeners.delete(fn);
}

/** Sends a full state update to every other window here and every screen on the network */
export function publishState(next: StatePayload) {
  start();
  const stamp: Stamp = { from: WINDOW_ID, seq: ++seq };
  // Same stamp on both copies, so whichever arrives second is dropped. (Our own window's listener also
  // receives this BroadcastChannel copy — that is how the other parts of this window get the update.)
  try {
    const channel = new BroadcastChannel(SYNC_CHANNEL);
    channel.postMessage({ type: 'UPDATE_STATE', payload: next, ...stamp });
    channel.close();
  } catch {}
  send({ type: 'BROADCAST_STATE', payload: next, ...stamp, sentAt: Date.now() });
}

function sendSnapshot(to: string) {
  if (!stateProvider) return;
  send({ type: 'BROADCAST_STATE', snapshotFor: to, payload: stateProvider(), from: WINDOW_ID, sentAt: Date.now() });
}

/** The console registers itself: it answers newcomers with the current state */
export function setConsoleStateProvider(provider: (() => StatePayload) | null) {
  start();
  stateProvider = provider;
  if (provider && ws?.readyState === WebSocket.OPEN) sendSnapshot('*');
}

/** Small side channels over the network (e.g. the video clock). Same-computer delivery stays on BroadcastChannel. */
export function publishNetworkChannel(channel: string, payload: unknown) {
  start();
  send({ type: 'CHANNEL', channel, payload, from: WINDOW_ID });
}

export function subscribeNetworkChannel(channel: string, fn: ChannelListener): () => void {
  start();
  if (!channelListeners.has(channel)) channelListeners.set(channel, new Set());
  channelListeners.get(channel)!.add(fn);
  return () => channelListeners.get(channel)?.delete(fn);
}

/** True while this window is connected to the RhemaVerse server (other computers can follow) */
export function isNetworkConnected(): boolean {
  return ws?.readyState === WebSocket.OPEN;
}

export function subscribeNetworkStatus(fn: () => void): () => void {
  start();
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
}
