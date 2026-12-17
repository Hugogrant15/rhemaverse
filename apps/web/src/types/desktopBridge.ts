export type DesktopUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'downloaded'
  | 'up-to-date'
  | 'error'
  | 'dev';

export interface DesktopUpdateState {
  status: DesktopUpdateStatus;
  currentVersion: string;
  availableVersion: string | null;
  releaseDate?: string | null;
  percent: number;
  message: string;
}

export interface RhemaVerseDesktopBridge {
  isDesktop: boolean;
  getVersion: () => Promise<string>;
  getUpdateState: () => Promise<DesktopUpdateState>;
  checkForUpdates: () => Promise<DesktopUpdateState>;
  installUpdate: () => Promise<void>;
  openMediaFolder?: () => Promise<string>;
  quitApp?: () => Promise<void>;
  onUpdateState: (callback: (state: DesktopUpdateState) => void) => () => void;
}

export function getDesktopBridge(): RhemaVerseDesktopBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as Window & { rhemaverseDesktop?: RhemaVerseDesktopBridge };
  return w.rhemaverseDesktop && w.rhemaverseDesktop.isDesktop ? w.rhemaverseDesktop : null;
}
