import Swal from 'sweetalert2';

/**
 * Custom-styled SweetAlert2 dialogs (confirm / error / warning) for RhemaVerse dark broadcast aesthetics.
 * Dialogs dim the screen behind them; toasts use BroadcastToast below, which never does.
 * Use the helpers in this file rather than firing these directly, so every alert is styled.
 */
const BroadcastSwal = Swal.mixin({
  background: '#0d0f17',
  color: '#f8fafc',
  backdrop: 'rgba(0, 0, 0, 0.75)',
  customClass: {
    popup: 'border border-slate-800 rounded-2xl shadow-2xl backdrop-blur-md',
    title: 'text-slate-100 font-bold tracking-wide',
    htmlContainer: 'text-slate-300 text-sm leading-relaxed',
    confirmButton: 'px-4 py-2 rounded-xl font-bold text-xs shadow-lg transition active:scale-95 cursor-pointer mx-1.5',
    cancelButton: 'px-4 py-2 rounded-xl font-semibold text-xs transition active:scale-95 cursor-pointer mx-1.5'
  },
  buttonsStyling: false
});

// Top-right toast: no backdrop (it must never dim the console), gone after 2 s
const TOAST_DURATION_MS = 2000;
const BroadcastToast = Swal.mixin({
  toast: true,
  position: 'top-end',
  background: '#0d0f17',
  color: '#f8fafc',
  showConfirmButton: false,
  timer: TOAST_DURATION_MS,
  timerProgressBar: true,
  customClass: {
    popup: 'bg-slate-900 border border-slate-800 rounded-xl shadow-xl',
    title: 'text-slate-100 font-bold tracking-wide'
  }
});

export interface ConfirmDestructiveOptions {
  title: string;
  text?: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
}

/**
 * Fires a dark-themed broadcast confirmation modal for destructive operations
 * (e.g. deleting worship songs, deleting giving accounts, deleting announcements, or clearing logs)
 */
export async function confirmDestructiveAction({
  title,
  text = 'This action cannot be undone.',
  confirmButtonText = 'Yes, Delete',
  cancelButtonText = 'Cancel'
}: ConfirmDestructiveOptions): Promise<boolean> {
  const result = await BroadcastSwal.fire({
    title,
    text,
    icon: 'warning',
    iconColor: '#f43f5e', // Rose 500
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
    focusCancel: true,
    customClass: {
      popup: 'border border-slate-800 rounded-2xl shadow-2xl bg-[#0d0f17]',
      title: 'text-slate-100 font-bold text-base',
      htmlContainer: 'text-slate-400 text-xs',
      confirmButton: 'bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-lg shadow-rose-600/30 transition active:scale-95 cursor-pointer mx-1.5',
      cancelButton: 'bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl font-semibold text-xs border border-slate-700 transition active:scale-95 cursor-pointer mx-1.5'
    }
  });

  return Boolean(result.isConfirmed);
}

const MAX_TITLES_IN_CONFIRM = 4;

/**
 * Delete confirmation for one or many library items, naming what will go
 * (e.g. 'Delete 6 Videos?' — "A", "B", "C", "D" and 2 more).
 */
export function confirmMediaDelete(titles: string[], noun: { one: string; many: string }): Promise<boolean> {
  if (titles.length === 1) {
    return confirmDestructiveAction({
      title: `Delete ${noun.one}?`,
      text: `"${titles[0]}" will be permanently removed. This cannot be undone.`,
      confirmButtonText: `Yes, Delete ${noun.one}`
    });
  }
  const shown = titles.slice(0, MAX_TITLES_IN_CONFIRM).map((t) => `"${t}"`).join(', ');
  const more = titles.length > MAX_TITLES_IN_CONFIRM ? ` and ${titles.length - MAX_TITLES_IN_CONFIRM} more` : '';
  return confirmDestructiveAction({
    title: `Delete ${titles.length} ${noun.many}?`,
    text: `${shown}${more} will be permanently removed. This cannot be undone.`,
    confirmButtonText: `Yes, Delete ${titles.length} ${noun.many}`
  });
}

export interface ConfirmSaveOptions {
  title?: string;
  text?: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
}

/**
 * Fires a dark-themed broadcast confirmation modal when saving edits
 */
export async function confirmSaveAction({
  title = 'Save Changes?',
  text = 'Are you sure you want to save and apply these changes?',
  confirmButtonText = 'Yes, Save Changes',
  cancelButtonText = 'Cancel'
}: ConfirmSaveOptions = {}): Promise<boolean> {
  const result = await BroadcastSwal.fire({
    title,
    text,
    icon: 'question',
    iconColor: '#f59e0b', // Amber 500
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
    focusConfirm: true,
    customClass: {
      popup: 'border border-slate-800 rounded-2xl shadow-2xl bg-[#0d0f17]',
      title: 'text-slate-100 font-bold text-base',
      htmlContainer: 'text-slate-400 text-xs',
      confirmButton: 'bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 rounded-xl font-bold text-xs shadow-lg shadow-amber-500/30 transition active:scale-95 cursor-pointer mx-1.5',
      cancelButton: 'bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl font-semibold text-xs border border-slate-700 transition active:scale-95 cursor-pointer mx-1.5'
    }
  });

  return Boolean(result.isConfirmed);
}

/**
 * Error modal for failures the operator must notice (e.g. an upload that was not saved)
 */
export function showErrorAlert(title: string, text: string) {
  BroadcastSwal.fire({
    title,
    text,
    icon: 'error',
    iconColor: '#f43f5e',
    confirmButtonText: 'OK',
    customClass: {
      confirmButton: 'px-4 py-2 rounded-xl font-bold text-xs shadow-lg bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer'
    }
  });
}

/**
 * Warning modal: the action succeeded but the operator should know something (e.g. a low-resolution flier)
 */
export function showWarningAlert(title: string, text: string) {
  BroadcastSwal.fire({
    title,
    text,
    icon: 'warning',
    iconColor: '#f59e0b',
    confirmButtonText: 'OK',
    customClass: {
      confirmButton: 'px-4 py-2 rounded-xl font-bold text-xs shadow-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition cursor-pointer'
    }
  });
}

/**
 * Success Toast popup for quick feedback
 */
export function showSuccessToast(title: string) {
  BroadcastToast.fire({
    icon: 'success',
    iconColor: '#10b981', // Emerald
    title
  });
}
