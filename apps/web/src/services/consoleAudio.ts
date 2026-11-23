// The console's audio mixer: what this computer sends to the sound desk.
// Video (the on-air clip) and Live feed (the zonal broadcast) each have a fader, mute and meter, then a
// master fader, then the chosen output device (e.g. the headphone jack or a USB sound card wired to the desk).
// Settings are per computer: the desk is wired to this machine, not to the service.

export type MixerChannel = 'video' | 'audio' | 'feed' | 'master';

export interface ChannelSettings {
  /** 0–1.5 (1 = unchanged; above 1 boosts a quiet clip) */
  level: number;
  muted: boolean;
}

export interface MixerSettings {
  video: ChannelSettings;
  /** Audio clips (MP3 proclamations, music) from the Media board */
  audio: ChannelSettings;
  feed: ChannelSettings;
  master: ChannelSettings;
  /** '' = the computer's default output */
  outputDeviceId: string;
}

const STORAGE_KEY = 'rv_audio_mixer';
const DEFAULT_CHANNEL: ChannelSettings = { level: 1, muted: false };
const DEFAULTS: MixerSettings = { video: DEFAULT_CHANNEL, audio: DEFAULT_CHANNEL, feed: DEFAULT_CHANNEL, master: DEFAULT_CHANNEL, outputDeviceId: '' };

function load(): MixerSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as Partial<MixerSettings> | null;
    if (!raw) return DEFAULTS;
    const ch = (c: Partial<ChannelSettings> | undefined): ChannelSettings => ({
      level: typeof c?.level === 'number' ? Math.min(1.5, Math.max(0, c.level)) : 1,
      muted: Boolean(c?.muted)
    });
    return { video: ch(raw.video), audio: ch(raw.audio), feed: ch(raw.feed), master: ch(raw.master), outputDeviceId: raw.outputDeviceId ?? '' };
  } catch {
    return DEFAULTS;
  }
}

let settings: MixerSettings = load();
const listeners = new Set<() => void>();

function changed() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
  applyGains();
  listeners.forEach((fn) => fn());
}

export function subscribeMixer(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getMixerSettings(): MixerSettings {
  return settings;
}

export function setChannel(channel: MixerChannel, patch: Partial<ChannelSettings>) {
  settings = { ...settings, [channel]: { ...settings[channel], ...patch } };
  changed();
}

// ---------- Web Audio graph (built on first use) ----------

interface Strip {
  gain: GainNode;
  meter: AnalyserNode;
}

type SinkAudioContext = AudioContext & { setSinkId?: (id: string) => Promise<void> };

let ctx: SinkAudioContext | null = null;
let strips: Record<MixerChannel, Strip> | null = null;
const attached = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();

function graph(): { ctx: SinkAudioContext; strips: Record<MixerChannel, Strip> } {
  if (!ctx || !strips) {
    ctx = new AudioContext() as SinkAudioContext;
    const make = (): Strip => {
      const gain = ctx!.createGain();
      const meter = ctx!.createAnalyser();
      meter.fftSize = 1024;
      gain.connect(meter);
      return { gain, meter };
    };
    strips = { video: make(), audio: make(), feed: make(), master: make() };
    strips.video.meter.connect(strips.master.gain);
    strips.audio.meter.connect(strips.master.gain);
    strips.feed.meter.connect(strips.master.gain);
    strips.master.meter.connect(ctx.destination);
    applyGains();
    if (settings.outputDeviceId) void applyOutputDevice(settings.outputDeviceId);
    // Chrome starts audio paused until the operator clicks or types in this window
    const resume = () => {
      if (ctx && ctx.state === 'suspended') void ctx.resume().then(() => listeners.forEach((fn) => fn()));
    };
    window.addEventListener('pointerdown', resume, true);
    window.addEventListener('keydown', resume, true);
    ctx.onstatechange = () => listeners.forEach((fn) => fn());
  }
  return { ctx, strips };
}

function applyGains() {
  if (!strips) return;
  (['video', 'audio', 'feed', 'master'] as MixerChannel[]).forEach((ch) => {
    const s = settings[ch];
    strips![ch].gain.gain.value = s.muted ? 0 : s.level;
  });
}

/** Routes a <video>/<audio> element's sound through a channel (once per element). */
export function attachMediaElement(el: HTMLMediaElement, channel: Exclude<MixerChannel, 'master'>) {
  if (attached.has(el)) return;
  const g = graph();
  const source = g.ctx.createMediaElementSource(el);
  source.connect(g.strips[channel].gain);
  attached.set(el, source);
  if (g.ctx.state === 'suspended') void g.ctx.resume().catch(() => {});
}

/** Routes a live stream's sound (e.g. a captured broadcast) through a channel; returns a disconnect. */
export function attachStream(stream: MediaStream, channel: Exclude<MixerChannel, 'master'>): () => void {
  if (stream.getAudioTracks().length === 0) return () => {};
  const g = graph();
  const source = g.ctx.createMediaStreamSource(stream);
  source.connect(g.strips[channel].gain);
  if (g.ctx.state === 'suspended') void g.ctx.resume().catch(() => {});
  return () => source.disconnect();
}

/** 'running' | 'suspended' (browser waiting for a click) | 'off' (nothing has played yet) */
export function audioEngineState(): 'running' | 'suspended' | 'off' {
  if (!ctx) return 'off';
  return ctx.state === 'running' ? 'running' : 'suspended';
}

export function resumeAudio() {
  if (ctx && ctx.state !== 'running') void ctx.resume().then(() => listeners.forEach((fn) => fn()));
}

/** Peak level of a channel right now, 0–1 (for the meters) */
export function channelPeak(channel: MixerChannel): number {
  if (!strips) return 0;
  const meter = strips[channel].meter;
  const data = new Float32Array(meter.fftSize);
  meter.getFloatTimeDomainData(data);
  let peak = 0;
  for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
  return Math.min(1, peak);
}

// ---------- output device (what feeds the desk) ----------

export function outputDeviceSupported(): boolean {
  return typeof (AudioContext.prototype as SinkAudioContext).setSinkId === 'function';
}

async function applyOutputDevice(deviceId: string) {
  if (!ctx?.setSinkId) return;
  try {
    await ctx.setSinkId(deviceId);
  } catch (err) {
    console.warn('Could not switch audio output:', err);
  }
}

export async function setOutputDevice(deviceId: string) {
  settings = { ...settings, outputDeviceId: deviceId };
  changed();
  await applyOutputDevice(deviceId);
}

export async function listOutputDevices(): Promise<MediaDeviceInfo[]> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'audiooutput' && d.deviceId !== 'default' && d.deviceId !== 'communications');
  } catch {
    return [];
  }
}
