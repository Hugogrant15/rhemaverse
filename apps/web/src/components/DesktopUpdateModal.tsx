import React, { useEffect } from 'react';
import { CheckCircle2, DownloadCloud, RefreshCw, ShieldCheck, X } from 'lucide-react';
import type { DesktopUpdateState } from '../types/desktopBridge';

interface DesktopUpdateModalProps {
  isOpen: boolean;
  update: DesktopUpdateState;
  onClose: () => void;
  onInstallNow: () => void;
}

function formatReleaseDate(raw?: string | null): string | null {
  if (!raw) return null;
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export const DesktopUpdateModal: React.FC<DesktopUpdateModalProps> = ({
  isOpen,
  update,
  onClose,
  onInstallNow
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDownloading = update.status === 'downloading';
  const targetVersion = update.availableVersion || 'New';
  const releaseDateLabel = formatReleaseDate(update.releaseDate);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="RhemaVerse Software Update"
      onClick={onClose}
      className="fixed inset-0 z-[95] bg-black/55 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl overflow-hidden bg-[#fffdf9] dark:bg-[#0d121f] border border-amber-700/20 dark:border-amber-500/25 shadow-2xl text-[#141926] dark:text-slate-100"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111728] flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/brand/rhemaverse-icon.png"
              alt="RhemaVerse"
              className="w-10 h-10 rounded-xl object-contain shrink-0 shadow-sm"
            />
            <div className="min-w-0">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-600/25 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-[10px] font-bold tracking-wider uppercase mb-1">
                {isDownloading ? 'New Update Downloading' : 'Update Ready'}
              </span>
              <h2 className="text-base font-extrabold tracking-tight text-[#141926] dark:text-white truncate">
                RhemaVerse v{targetVersion}
              </h2>
              <div className="flex items-center gap-2 text-[11px] text-[#525866] dark:text-slate-400">
                <span className="font-mono font-semibold">
                  v{update.currentVersion} &rarr; v{targetVersion}
                </span>
                {releaseDateLabel && <span>· Released {releaseDateLabel}</span>}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close update modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-[#141926] dark:hover:text-white hover:bg-[#efece4] dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {isDownloading ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-2 text-[#141926] dark:text-slate-200">
                  <RefreshCw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-spin" />
                  <span>Downloading verified update…</span>
                </span>
                <span className="font-mono text-amber-700 dark:text-amber-300 font-bold">
                  {update.percent}%
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(4, update.percent)}%` }}
                />
              </div>

              <p className="text-[11px] text-[#525866] dark:text-slate-400 leading-relaxed">
                You can close this popup and keep running the service — the download continues quietly in the background.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/12 border border-emerald-600/25 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Verified installer downloaded and ready to install</span>
              </div>

              <div className="space-y-2 text-xs text-[#262c3a] dark:text-slate-300">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>All songs, media, announcements, Rhapsody &amp; Deepgram API key stay saved.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Installs cleanly in ~10 seconds and reopens RhemaVerse automatically.</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-stone-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111728] flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-[#efece4] hover:bg-[#e4dfd2] dark:bg-slate-800 dark:hover:bg-slate-700 text-[#262c3a] dark:text-slate-200 font-semibold text-xs transition cursor-pointer"
          >
            {isDownloading ? 'Keep in Background' : 'Update After Service'}
          </button>

          {!isDownloading && (
            <button
              type="button"
              onClick={onInstallNow}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition cursor-pointer"
            >
              <DownloadCloud className="w-4 h-4" />
              <span>Restart &amp; Install v{targetVersion}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
