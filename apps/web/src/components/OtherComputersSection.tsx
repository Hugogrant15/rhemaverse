import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Check, Copy, Wifi, WifiOff } from 'lucide-react';
import { serverMediaUrl } from '../services/mediaServer';
import { isNetworkConnected, subscribeNetworkStatus } from '../services/networkSync';

const PAGES = [
  { path: '/stage', label: "Pastor's screen" },
  { path: '/key', label: 'Switcher feed (green)' },
  { path: '/projector', label: 'Projector' }
];

/**
 * Screens ▾ → "On another computer": the exact addresses to open on the pastor's laptop (or any computer
 * on the church network), with copy buttons and whether this console is reachable.
 */
export const OtherComputersSection: React.FC = () => {
  const connected = useSyncExternalStore(subscribeNetworkStatus, isNetworkConnected);
  const [addresses, setAddresses] = useState<string[] | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const port = window.location.port ? `:${window.location.port}` : '';

  useEffect(() => {
    let cancelled = false;
    fetch(serverMediaUrl('/api/network'))
      .then((res) => res.json() as Promise<{ addresses: string[] }>)
      .then((data) => !cancelled && setAddresses(data.addresses))
      .catch(() => !cancelled && setAddresses([]));
    return () => {
      cancelled = true;
    };
  }, []);

  const copy = (url: string) => {
    void navigator.clipboard?.writeText(url).then(() => {
      setCopied(url);
      setTimeout(() => setCopied((c) => (c === url ? null : c)), 1500);
    });
  };

  return (
    <div className="px-3 pt-1 pb-2 space-y-1.5">
      <p className={`flex items-center gap-1.5 text-[11px] ${connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
        {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
        {connected ? 'Other computers can follow this console.' : "The RhemaVerse server isn't running — other computers can't follow."}
      </p>
      {addresses === null ? (
        <p className="text-[11px] text-slate-500">Finding this computer's address…</p>
      ) : addresses.length === 0 ? (
        <p className="text-[11px] text-slate-500">Connect this computer to the church Wi-Fi or network cable.</p>
      ) : (
        addresses.slice(0, 2).map((ip) =>
          PAGES.map((page) => {
            const url = `http://${ip}${port}${page.path}`;
            return (
              <div key={url} className="flex items-center gap-2">
                <span className="w-32 shrink-0 text-[11px] text-slate-500">{page.label}</span>
                <code className="flex-1 min-w-0 truncate text-[11px] text-slate-800 dark:text-slate-100" title={url}>
                  {url}
                </code>
                <button
                  type="button"
                  onClick={() => copy(url)}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                  title={`Copy ${url}`}
                  aria-label={`Copy address for ${page.label}`}
                >
                  {copied === url ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            );
          })
        )
      )}
      <p className="text-[11px] text-slate-500 leading-snug">
        Open the address in Chrome on that computer and press F11. If it won't load, allow RhemaVerse through Windows Firewall on this computer.
      </p>
    </div>
  );
};
