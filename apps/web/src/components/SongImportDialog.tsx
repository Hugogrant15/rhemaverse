import React, { useEffect, useMemo, useState } from 'react';
import { FileUp, X } from 'lucide-react';
import { SongItem } from '../data/songsData';
import { readSongFile } from '../services/songLibrary';
import { lyricsToSlides, normalizeForSearch } from '../utils/songText';

interface SongImportDialogProps {
  files: File[];
  library: SongItem[];
  onAdd: (songs: SongItem[]) => void;
  onClose: () => void;
}

interface Row {
  fileName: string;
  title: string;
  artist: string;
  lyrics: string;
  slides: number;
  duplicate: boolean;
  error?: string;
  checked: boolean;
}

/** Several song files at once: read them all, list what was found, add the ticked ones. Songs already in the library start unticked. */
export const SongImportDialog: React.FC<SongImportDialogProps> = ({ files, library, onAdd, onClose }) => {
  const [rows, setRows] = useState<Row[]>([]);
  const [progress, setProgress] = useState<string | null>('Reading the files…');
  const known = useMemo(() => new Set(library.map((s) => normalizeForSearch(s.title))), [library]);

  // Reading files is a one-off job when the dialog opens, not an API call
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const found: Row[] = [];
      const seen = new Set(known);
      for (const [i, file] of files.entries()) {
        if (cancelled) return;
        setProgress(`Reading ${i + 1} of ${files.length}: ${file.name}`);
        try {
          const read = await readSongFile(file);
          const key = normalizeForSearch(read.title);
          const slides = lyricsToSlides(read.lyrics).length;
          const duplicate = seen.has(key);
          seen.add(key);
          found.push({ fileName: file.name, ...read, slides, duplicate, checked: !duplicate && slides > 0 && Boolean(read.title) });
        } catch (err) {
          found.push({ fileName: file.name, title: file.name, artist: '', lyrics: '', slides: 0, duplicate: false, checked: false, error: err instanceof Error ? err.message : 'Could not be read' });
        }
        setRows([...found]);
      }
      setProgress(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [files, known]);

  const chosen = rows.filter((r) => r.checked);
  const add = () =>
    onAdd(
      chosen.map((r, i) => ({ id: `song-${Date.now()}-${i}`, title: r.title, artist: r.artist, lyrics: r.lyrics, slides: lyricsToSlides(r.lyrics) }))
    );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-label="Import songs">
      <div className="w-full max-w-2xl max-h-[85vh] bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
            <FileUp className="w-4 h-4" />
            <span>Import songs</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800" title="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        {progress && <p className="px-5 pt-3 text-sky-300">{progress}</p>}
        <ul className="flex-1 overflow-y-auto divide-y divide-slate-800/70 px-2 py-2" aria-label="Songs found">
          {rows.map((r, i) => (
            <li key={`${r.fileName}-${i}`}>
              <label className={`flex items-start gap-2.5 px-3 py-2 rounded-lg ${r.error ? 'opacity-60' : 'cursor-pointer hover:bg-slate-800/50'}`}>
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={r.checked}
                  disabled={Boolean(r.error) || r.slides === 0}
                  onChange={(e) => setRows((prev) => prev.map((x, j) => (j === i ? { ...x, checked: e.target.checked } : x)))}
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-slate-100 truncate">{r.title || r.fileName}</span>
                  <span className="block text-slate-400 truncate">
                    {r.error ?? `${r.slides} slides${r.artist ? ` · ${r.artist}` : ''}`}
                    {r.duplicate && <span className="text-amber-300"> · already in your library</span>}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <div className="px-5 py-3 border-t border-slate-800 flex justify-end gap-2">
          <button onClick={onClose} className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium">
            Cancel
          </button>
          <button
            onClick={add}
            disabled={chosen.length === 0 || Boolean(progress)}
            className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold"
          >
            Add {chosen.length} {chosen.length === 1 ? 'song' : 'songs'}
          </button>
        </div>
      </div>
    </div>
  );
};
