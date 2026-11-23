// The heading shown above the countdown ("SERVICE TIME"). The operator types any heading; the quick-pick
// list is theirs to edit (save new ones, remove ones they don't use) and is kept on this computer.

export const DEFAULT_TIMER_TITLE = 'SERVICE TIME';

const PRESETS_KEY = 'rv_timer_title_presets';
const STARTER_PRESETS = ['SERVICE TIME', 'SERVICE STARTS IN', 'SERMON TIME', 'OFFERING'];

export function loadTimerTitlePresets(): string[] {
  try {
    const saved = localStorage.getItem(PRESETS_KEY);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed.filter((p): p is string => typeof p === 'string');
    }
  } catch {}
  return STARTER_PRESETS;
}

export function saveTimerTitlePresets(presets: string[]): void {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
  } catch {}
}

/** The heading to show: the operator's text, the default if never set, nothing if they cleared it. */
export function resolveTimerTitle(title: string | undefined): string {
  return (title ?? DEFAULT_TIMER_TITLE).trim();
}
