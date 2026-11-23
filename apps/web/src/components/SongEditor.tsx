import React, { useMemo, useRef, useState } from 'react';
import { FileUp, Music, X } from 'lucide-react';
import { VerseItem } from '../data/sampleData';
import { SongItem } from '../data/songsData';
import { StudioState } from '../stores/studioStore';
import { LoveWorldRibbon } from './LoveWorldRibbon';
import { lyricsToSlides, normalizeForSearch, songLyricsText } from '../utils/songText';
import { readSongFile } from '../services/songLibrary';

interface SongEditorProps {
  /** The song being edited, or null for a new one */
  song: SongItem | null;
  library: SongItem[];
  state: StudioState;
  onSave: (song: SongItem) => void;
  onClose: () => void;
}

const PLACEHOLDER = `Verse 1
The living word,
Dear Lord Jesus

Chorus
The living word,
You are all powerful`;

/** Add or edit a song: paste the lyrics (headings included), see the slides they make, save. */
export const SongEditor: React.FC<SongEditorProps> = ({ song, library, state, onSave, onClose }) => {
  const [title, setTitle] = useState(song?.title ?? '');
  const [artist, setArtist] = useState(song?.artist ?? '');
  const [lyrics, setLyrics] = useState(song ? songLyricsText(song) : '');
  const [previewAt, setPreviewAt] = useState(0);
  const [reading, setReading] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const slides = useMemo(() => lyricsToSlides(lyrics), [lyrics]);
  const shown = slides[Math.min(previewAt, slides.length - 1)];
  const duplicate = useMemo(() => {
    const t = normalizeForSearch(title);
    return t ? library.find((s) => s.id !== song?.id && normalizeForSearch(s.title) === t) : undefined;
  }, [title, library, song?.id]);
  const canSave = Boolean(title.trim() && slides.length);

  const openFile = async (file: File) => {
    setReadError(null);
    setReading(`Reading ${file.name}…`);
    try {
      const read = await readSongFile(file, (message) => setReading(message));
      setLyrics(read.lyrics);
      if (!title.trim()) setTitle(read.title);
      if (!artist.trim() && read.artist) setArtist(read.artist);
    } catch (err) {
      setReadError(err instanceof Error ? err.message : 'This file could not be read.');
    } finally {
      setReading(null);
    }
  };

  const save = () => {
    if (!canSave) return;
    onSave({ id: song?.id ?? `song-${Date.now()}`, title: title.trim(), artist: artist.trim(), lyrics, slides });
  };

  const previewVerse: VerseItem | null = shown
    ? { id: 'song-preview', book: title || 'Song', chapter: 1, verse: 1, translation: shown.section, confidence: 100, text: shown.lines.join('\n'), isSong: true, songLines: shown.lines, songSlides: slides.map((s) => s.lines) }
    : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-label={song ? 'Edit song' : 'Add a song'}>
      <div className="w-full max-w-5xl max-h-[92vh] bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
            <Music className="w-4 h-4" />
            <span>{song ? 'Edit song' : 'Add a song'}</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800" title="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4 p-5 overflow-y-auto text-xs">
          {/* Left: what the operator types */}
          <div className="flex flex-col gap-3 min-h-0">
            <div>
              <label htmlFor="song-title" className="text-slate-300 font-bold block mb-1">Song title</label>
              <input
                id="song-title"
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. The Living Word"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm text-slate-100 font-bold focus:outline-none focus:border-amber-500"
              />
              {duplicate && <p className="text-[11px] text-amber-300 mt-1">A song called “{duplicate.title}” is already in your library.</p>}
            </div>
            <div>
              <label htmlFor="song-artist" className="text-slate-300 font-bold block mb-1">
                Artist <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <input
                id="song-artist"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="e.g. Loveworld Singers"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="song-lyrics" className="text-slate-300 font-bold">Lyrics</label>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold"
                  title="Read the lyrics from a PDF, a photo, a text or ChordPro file"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Open a file</span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.txt,.cho,.chordpro,.pro,.png,.jpg,.jpeg,.webp,image/*,application/pdf,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void openFile(file);
                  }}
                />
              </div>
              <textarea
                id="song-lyrics"
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                placeholder={PLACEHOLDER}
                className="flex-1 min-h-[16rem] w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-[13px] text-slate-100 leading-relaxed focus:outline-none focus:border-amber-500 resize-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Paste the whole song. Headings like <b>Verse 1</b>, <b>Chorus</b>, <b>Bridge</b> or <b>Solo:</b> show here only, never on the screens. Up to three lines go on each slide; a blank line starts a new slide.
              </p>
              {reading && <p className="text-[11px] text-sky-300 mt-1">{reading}</p>}
              {readError && <p className="text-[11px] text-rose-300 mt-1">{readError}</p>}
            </div>
          </div>

          {/* Right: what the screens will show */}
          <div className="flex flex-col gap-2 min-h-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Strip preview</span>
            <div
              className="rounded-lg overflow-hidden border border-slate-800 bg-[#090a10] flex flex-col justify-end shrink-0"
              style={{ aspectRatio: state.ribbonHeight === '35%' ? 16 / (9 * 0.35) : 16 / (9 * 0.3) }}
            >
              {previewVerse && <LoveWorldRibbon verse={previewVerse} isCompact={true} template={state.activeTemplate} ribbonHeight={state.ribbonHeight} />}
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">
              On the screens: {slides.length} {slides.length === 1 ? 'slide' : 'slides'}
            </span>
            <ol className="flex-1 min-h-[10rem] overflow-y-auto rounded-lg border border-slate-800 divide-y divide-slate-800/70" aria-label="Slides">
              {slides.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setPreviewAt(i)}
                    className={`w-full text-left px-2.5 py-1.5 flex gap-2 ${shown?.id === s.id ? 'bg-amber-500/10' : 'hover:bg-slate-800/60'}`}
                  >
                    <span className="w-24 shrink-0 text-[10px] font-bold text-amber-300/80 uppercase truncate pt-0.5">
                      {s.section !== slides[i - 1]?.section ? s.section : ''}
                    </span>
                    <span className="text-slate-200 leading-snug">
                      {s.lines.map((l, j) => (
                        <span key={j} className="block">{l}</span>
                      ))}
                    </span>
                  </button>
                </li>
              ))}
              {slides.length === 0 && <li className="p-4 text-slate-500 text-center">The slides appear here as you paste.</li>}
            </ol>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-800 flex justify-end gap-2">
          <button onClick={onClose} className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium">
            Cancel
          </button>
          <button
            onClick={save}
            disabled={!canSave}
            className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs"
          >
            {song ? 'Save changes' : 'Save to library'}
          </button>
        </div>
      </div>
    </div>
  );
};
