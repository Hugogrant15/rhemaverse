import React, { useEffect, useState } from 'react';
import { Globe, X, Copy, Check, ExternalLink, Tv, Monitor, Layers, MonitorUp, QrCode } from 'lucide-react';

interface NetworkCastModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NetworkCastModal: React.FC<NetworkCastModalProps> = ({ isOpen, onClose }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const host = window.location.host;
  const protocol = window.location.protocol;
  const origin = `${protocol}//${host}`;

  const links = [
    {
      id: 'key',
      name: 'Switcher Feed — Green (Feelworld / vMix)',
      desc: 'Solid chroma-key green behind the ribbon for hardware video switchers',
      url: `${origin}/key`,
      icon: <MonitorUp className="w-4 h-4 text-emerald-500 shrink-0" />
    },
    {
      id: 'projector',
      name: 'Auditorium Projector Display',
      desc: 'Connect to HDMI / Stage Projector on dual-monitor or second computer',
      url: `${origin}/projector`,
      icon: <Tv className="w-4 h-4 text-amber-500 shrink-0" />
    },
    {
      id: 'stage',
      name: 'Pastor Stage Confidence Monitor',
      desc: 'Large prompter screen with live clock, countdown timer, and stage alerts',
      url: `${origin}/stage`,
      icon: <Monitor className="w-4 h-4 text-sky-500 shrink-0" />
    },
    {
      id: 'obs',
      name: 'OBS / vMix Broadcast Lower-Third',
      desc: '100% transparent browser source for live video streaming overlays',
      url: `${origin}/lower-third`,
      icon: <Layers className="w-4 h-4 text-purple-500 shrink-0" />
    }
  ];

  const handleCopy = (key: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 select-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Network Cast and Displays Hub"
    >
      <div
        className="w-full max-w-xl max-h-[90vh] bg-[#fffdf9] dark:bg-[#0f1117] border border-stone-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (always visible) */}
        <div className="shrink-0 min-h-14 px-4 sm:px-6 py-2.5 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-[#fbfaf7] dark:bg-[#12151e]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-500 flex items-center justify-center font-bold">
              <Globe className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#141926] dark:text-slate-100 truncate">Network Cast & Displays Hub</h2>
              <p className="text-[11px] text-[#525866] dark:text-slate-500 truncate">Live URLs for Switcher, Projector, Stage Prompter & OBS</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Network Cast Hub"
            className="shrink-0 p-1.5 rounded-lg text-stone-400 hover:text-[#141926] dark:hover:text-white hover:bg-[#efece4] dark:hover:bg-slate-700 bg-[#f5f2ea] dark:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
          {/* LAN Connection Banner */}
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-2.5 h-2.5 shrink-0 rounded-full bg-emerald-500 animate-ping" />
              <div className="min-w-0">
                <span className="font-bold text-emerald-800 dark:text-emerald-300 block">
                  Wi-Fi & LAN Network Synchronized
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400">
                  Any device connected to the church Wi-Fi can open these display endpoints.
                </span>
              </div>
            </div>
            <span className="shrink-0 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold">
              PORT 8080 SYNC
            </span>
          </div>

          {/* Links list */}
          <div className="space-y-3">
            {links.map((link) => (
              <div
                key={link.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 space-y-2 hover:border-slate-300 dark:hover:border-slate-700 transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {link.icon}
                    <span className="font-bold text-slate-900 dark:text-slate-100">{link.name}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(link.id, link.url)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-semibold transition cursor-pointer"
                      title="Copy URL to clipboard"
                    >
                      {copiedKey === link.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => window.open(link.url, '_blank')}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold transition shadow-sm cursor-pointer"
                      title="Launch display in new window"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Launch</span>
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500">{link.desc}</p>

                <div className="p-1.5 rounded bg-slate-200/70 dark:bg-slate-950 font-mono text-[11px] text-amber-600 dark:text-amber-400 truncate">
                  {link.url}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Tablet / Phone Connect Helper */}
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 shrink-0 text-amber-500" />
              <span>To control or view from Pastor's iPad, enter your laptop's local IP (e.g. <code>http://192.168.x.x:5173</code>)</span>
            </div>
          </div>
        </div>

        {/* Footer (always visible) */}
        <div className="shrink-0 h-12 px-4 sm:px-6 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between bg-[#fbfaf7] dark:bg-[#12151e]">
          <span className="text-[11px] text-[#525866] dark:text-slate-500">Press Esc or click outside to close</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#efece4] dark:bg-slate-800 hover:bg-[#e5dfd2] dark:hover:bg-slate-700 text-[#141926] dark:text-slate-200 font-bold text-xs transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
