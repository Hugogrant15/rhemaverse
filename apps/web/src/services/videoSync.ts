// Keeps every video output (console program player, projector screens, studio mirror, preview deck)
// on one timeline, and lets screens tell the console whether they are playing sound.
//
// The clock travels on BroadcastChannel (every window on THIS computer) and over the network (screens on
// other computers, e.g. the pastor's laptop). Sound status stays on this computer: it exists to warn about
// two outputs feeding the same PA, which only happens on one machine.
import { publishNetworkChannel, subscribeNetworkChannel } from './networkSync';

const CLOCK_CHANNEL = 'rhemaverse_video_clock';
const STATUS_CHANNEL = 'rhemaverse_output_audio';

/** Published by the console's program player — the master clock — about twice a second. */
export interface VideoClockMessage {
  videoId: string;
  time: number; // seconds into the video when the message was sent
  playing: boolean;
  sentAt: number; // Date.now() at send time
}

/** Published by each output about its sound so the console can show it and warn about echo. */
export interface OutputAudioStatus {
  outputId: string; // 'console' or a per-screen id
  label: string;
  soundOn: boolean; // this output's "play sound here" switch
  blocked: boolean; // Chrome refused to play sound until someone clicks that window
  playing: boolean;
  sentAt: number;
}

function open(name: string): BroadcastChannel | null {
  try {
    return new BroadcastChannel(name);
  } catch {
    return null;
  }
}

export function createClockPublisher() {
  const channel = open(CLOCK_CHANNEL);
  return {
    publish: (message: VideoClockMessage) => {
      channel?.postMessage(message);
      publishNetworkChannel(CLOCK_CHANNEL, message);
    },
    close: () => channel?.close()
  };
}

export function subscribeToClock(onMessage: (message: VideoClockMessage) => void): () => void {
  const channel = open(CLOCK_CHANNEL);
  if (channel) channel.onmessage = (e: MessageEvent<VideoClockMessage>) => onMessage(e.data);
  // From another computer: its clock may differ by seconds, so time the message by its arrival (a LAN hop is
  // a few ms) instead of the sender's sentAt
  const unsubscribeNetwork = subscribeNetworkChannel(CLOCK_CHANNEL, (data) => onMessage({ ...(data as VideoClockMessage), sentAt: Date.now() }));
  return () => {
    channel?.close();
    unsubscribeNetwork();
  };
}

export function createStatusPublisher() {
  const channel = open(STATUS_CHANNEL);
  return {
    publish: (status: OutputAudioStatus) => channel?.postMessage(status),
    close: () => channel?.close()
  };
}

export function subscribeToStatus(onStatus: (status: OutputAudioStatus) => void): () => void {
  const channel = open(STATUS_CHANNEL);
  if (!channel) return () => {};
  channel.onmessage = (e: MessageEvent<OutputAudioStatus>) => onStatus(e.data);
  return () => channel.close();
}
