import Swal from 'sweetalert2';

/**
 * Custom-styled SweetAlert2 configured for RhemaVerse dark broadcast aesthetics
 */
export const BroadcastSwal = Swal.mixin({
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
 * Success Toast popup for quick feedback
 */
export function showSuccessToast(title: string) {
  BroadcastSwal.fire({
    toast: true,
    position: 'top-end',
    icon: 'success',
    iconColor: '#10b981', // Emerald
    title,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
    customClass: {
      popup: 'bg-slate-900 border border-slate-800 rounded-xl shadow-xl'
    }
  });
}
