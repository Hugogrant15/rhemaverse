import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileUp, Music, Pencil, Plus, Search, Star, Trash2, Upload, X, Eye, Play, Sparkles } from 'lucide-react';
import { SongItem, SongSlide } from '../data/songsData';
import { VerseItem } from '../data/sampleData';
import { StudioState } from '../stores/studioStore';
import { ScreenMonitor } from './ScreenMonitor';
import { SongEditor } from './SongEditor';
import { SongImportDialog } from './SongImportDialog';
import { confirmDestructiveAction, confirmSaveAction, showErrorAlert, showSuccessToast } from '../utils/alerts';
import { searchSongs, sectionBase } from '../utils/songText';
import { deleteSongFromLibrary, downloadLibraryBackup, loadSongLibrary, putSongs, readLibraryBackup } from '../services/songLibrary';

interface MusicStudioPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

const TONIGHT_KEY = 'rhemaverse_tonight_songs';
const CHOIR_NAME_KEY = 'rhemaverse_choir_intro_name';
// Enough results to scroll through; the count says how many matched in all
const MAX_RESULTS = 150;

function readChoirName(): string {
  try {
    const saved = localStorage.getItem(CHOIR_NAME_KEY);
    if (!saved || saved === 'LOVEWORLD SINGERS') return 'LoveWorld Singers';
    return saved;
  } catch {
    return 'LoveWorld Singers';
  }
}

function choirIntroVerse(name: string, songTitle?: string): VerseItem {
  const cleanName = name.trim() || 'LoveWorld Singers';
  const cleanTitle = songTitle?.trim() || undefined;
  return {
    id: `choir-intro-${cleanName.toLowerCase().replace(/\s+/g, '-')}`,
    book: 'MINISTERING',
    chapter: 1,
    verse: 1,
    translation: 'CHOIR INTRO',
    confidence: 100,
    text: cleanTitle ? `MINISTERING: ${cleanName} — ${cleanTitle}` : `MINISTERING: ${cleanName}`,
    isChoirIntro: true,
    choirIntro: {
      label: 'MINISTERING',
      name: cleanName,
      songTitle: cleanTitle
    }
  };
}

function readTonight(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(TONIGHT_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function slideVerse(song: SongItem, slide: SongSlide): VerseItem {
  return {
    id: `song-${song.id}-${slide.id}`,
    book: song.title,
    chapter: 1,
    verse: 1,
    translation: slide.section || 'WORSHIP',
    confidence: 100,
    text: slide.lines.join('\n'),
    isSong: true,
    songLines: slide.lines,
    songSlides: song.slides.map((s) => s.lines)
  };
}

/**
 * Worship songs: search the library by title, pick a song, and run through it slide by slide on the
 * strip (Space / → next, ← back, or click a line). Headings label the parts here and never reach the
 * screens; the jump buttons go to the next chorus / bridge wherever the worship leader takes it.
 */
export const MusicStudioPane: React.FC<MusicStudioPaneProps> = ({ state, updateState }) => {
  const [songs, setSongs] = useState<SongItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [position, setPosition] = useState(0);
  const [tonight, setTonight] = useState<string[]>(readTonight);
  const [choirName, setChoirName] = useState<string>(readChoirName);
  const [includeSongTitle, setIncludeSongTitle] = useState<boolean>(false);
  const [previewIntro, setPreviewIntro] = useState<boolean>(false);
  const [editor, setEditor] = useState<{ song: SongItem | null } | null>(null);
  const [importFiles, setImportFiles] = useState<File[] | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const restoreRef = useRef<HTMLInputElement>(null);

  // The library lives in the browser's database: opened once when the panel opens
  useEffect(() => {
    let cancelled = false;
    loadSongLibrary()
      .then((list) => {
        if (!cancelled) setSongs(list);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setSongs([]);
        setLoadError(err instanceof Error ? err.message : 'The song library could not be opened.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const library = songs ?? [];
  const matches = useMemo(() => searchSongs(library, query), [library, query]);
  const tonightSongs = useMemo(() => tonight.map((id) => library.find((s) => s.id === id)).filter((s): s is SongItem => Boolean(s)), [tonight, library]);

  // The song on the screens, so the panel opens on it
  const liveId = state.activeVerse?.isSong ? state.activeVerse.id : null;
  const isChoirIntroLive = Boolean(state.isOnAir && state.activeVerse?.isChoirIntro);
  const liveSong = liveId ? library.find((s) => liveId.startsWith(`song-${s.id}-`)) : undefined;
  const selected = library.find((s) => s.id === selectedId) ?? liveSong ?? tonightSongs[0] ?? matches[0]?.song;
  const introItem = choirIntroVerse(choirName, includeSongTitle ? selected?.title : undefined);

  const updateChoirName = (val: string) => {
    setChoirName(val);
    try {
      localStorage.setItem(CHOIR_NAME_KEY, val);
    } catch {
      // per-computer convenience only
    }
  };

  const pushChoirIntroLive = () => {
    updateState({
      activeVerse: introItem,
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
  };
  const slides = selected?.slides ?? [];
  const liveIndex = selected && liveId ? slides.findIndex((s) => liveId === `song-${selected.id}-${s.id}`) : -1;
  const at = Math.min(position, Math.max(0, slides.length - 1));
  const current = slides[at];

  const sections = useMemo(() => {
    const seen: string[] = [];
    for (const s of slides) {
      const base = sectionBase(s.section);
      if (base && !seen.includes(base)) seen.push(base);
    }
    return seen;
  }, [slides]);

  const persistTonight = (ids: string[]) => {
    setTonight(ids);
    try {
      localStorage.setItem(TONIGHT_KEY, JSON.stringify(ids));
    } catch {
      // per-computer convenience only
    }
  };

  const selectSong = (song: SongItem) => {
    setSelectedId(song.id);
    const live = liveId ? song.slides.findIndex((s) => liveId === `song-${song.id}-${s.id}`) : -1;
    setPosition(Math.max(0, live));
  };

  const goTo = (index: number) => {
    if (!selected) return;
    const slide = selected.slides[index];
    if (!slide) return;
    setPreviewIntro(false);
    setSelectedId(selected.id);
    setPosition(index);
    updateState({ activeVerse: slideVerse(selected, slide), isOnAir: true, isTextCleared: false, isBlackout: false });
  };

  /** The next part with this name after the current slide (wrapping round), e.g. the next chorus */
  const jumpTo = (base: string) => {
    const from = liveIndex >= 0 ? liveIndex : at - 1;
    const after = slides.findIndex((s, i) => i > from && sectionBase(s.section) === base && sectionBase(slides[i - 1]?.section ?? '') !== base);
    const first = slides.findIndex((s) => sectionBase(s.section) === base);
    goTo(after >= 0 ? after : first);
  };

  // Space = show the current slide, → / ← = next / previous; "/" = search. Caught before the console's own
  // keys so a press only acts once, and ignored while typing or while a window is open over the panel.
  const keys = useRef({ slides, at, liveIndex, goTo, blocked: false });
  keys.current = { slides, at, liveIndex, goTo, blocked: Boolean(editor || importFiles) };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = keys.current;
      if (e.key === '/' && !k.blocked) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      const step = e.code === 'ArrowRight' || e.code === 'ArrowDown' ? 1 : e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : e.code === 'Space' ? 0 : null;
      if (step === null) return;
      if (k.blocked) {
        e.stopImmediatePropagation();
        return;
      }
      if (k.slides.length === 0) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      // Not on the screens yet: the first press shows the current slide
      const target = k.liveIndex >= 0 ? k.at + step : k.at;
      k.goTo(Math.min(k.slides.length - 1, Math.max(0, target)));
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const saveSongs = async (changed: SongItem[], message: string) => {
    try {
      await putSongs(changed);
    } catch (err) {
      showErrorAlert('Not saved', err instanceof Error ? err.message : 'The song library could not be saved on this computer.');
      return false;
    }
    const ids = new Set(changed.map((s) => s.id));
    setSongs((prev) => [...(prev ?? []).filter((s) => !ids.has(s.id)), ...changed]);
    showSuccessToast(message);
    return true;
  };

  const handleSaved = async (song: SongItem) => {
    if (!(await saveSongs([song], `Saved "${song.title}"`))) return;
    setEditor(null);
    setSelectedId(song.id);
    // On the screens? Keep showing the same place in the edited song
    if (liveId?.startsWith(`song-${song.id}-`)) {
      const index = Math.min(Math.max(0, liveIndex), song.slides.length - 1);
      setPosition(index);
      if (song.slides[index]) updateState({ activeVerse: slideVerse(song, song.slides[index]) });
    } else {
      setPosition(0);
    }
  };

  const handleDelete = async (song: SongItem) => {
    const confirmed = await confirmDestructiveAction({
      title: `Delete "${song.title}"?`,
      text: 'This song will be removed from your library. This cannot be undone.',
      confirmButtonText: 'Yes, Delete Song'
    });
    if (!confirmed) return;
    try {
      await deleteSongFromLibrary(song.id);
    } catch (err) {
      showErrorAlert('Not deleted', err instanceof Error ? err.message : 'The song library could not be changed.');
      return;
    }
    setSongs((prev) => (prev ?? []).filter((s) => s.id !== song.id));
    persistTonight(tonight.filter((id) => id !== song.id));
    if (selectedId === song.id) setSelectedId(null);
    if (liveId?.startsWith(`song-${song.id}-`)) updateState({ isTextCleared: true });
    showSuccessToast(`"${song.title}" deleted`);
  };

  const handleRestore = async (file: File) => {
    let found: SongItem[];
    try {
      found = readLibraryBackup(await file.text());
    } catch (err) {
      showErrorAlert('Not restored', err instanceof Error ? err.message : 'This file could not be read.');
      return;
    }
    const confirmed = await confirmSaveAction({
      title: `Restore ${found.length} songs?`,
      text: 'Songs from the backup are added to your library. A song that is already here is replaced by the backup copy.',
      confirmButtonText: 'Yes, Restore',
      cancelButtonText: 'Cancel'
    });
    if (confirmed) await saveSongs(found, `${found.length} songs restored`);
  };

  const toggleTonight = (song: SongItem) =>
    persistTonight(tonight.includes(song.id) ? tonight.filter((id) => id !== song.id) : [...tonight, song.id]);

  const songRow = (song: SongItem, line?: string, number?: number) => {
    const isSelected = selected?.id === song.id;
    const isLive = liveSong?.id === song.id;
    return (
      <li key={song.id}>
        <button
          type="button"
          onClick={() => selectSong(song)}
          className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-start gap-2 transition cursor-pointer ${
            isSelected
              ? 'bg-amber-100 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200'
              : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
          }`}
        >
          {number !== undefined && <span className="w-4 shrink-0 text-[11px] font-bold text-slate-500 pt-px">{number}</span>}
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold truncate">{song.title}</span>
            {line ? (
              <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">“{line}”</span>
            ) : (
              song.artist && <span className="block text-[10px] text-slate-500 truncate">{song.artist}</span>
            )}
          </span>
          {isLive && <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 pt-0.5">● LIVE</span>}
        </button>
      </li>
    );
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-[#f5f3ee] dark:bg-[#0f1117] text-[#141926] dark:text-slate-100 relative">
      {/* Column 1: the library */}
      <aside className="w-80 border-r border-stone-200/90 dark:border-slate-800/80 flex flex-col bg-[#fbfaf7] dark:bg-[#0d0f14]/80 shrink-0" aria-label="Song library">
        <div className="h-10 px-3 border-b border-stone-200/90 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold">
            <Music className="w-4 h-4" />
            <span className="uppercase tracking-wider text-[11px]">Songs</span>
            {songs && <span className="text-[10px] font-semibold text-slate-500">{library.length.toLocaleString()}</span>}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => importRef.current?.click()}
              className="flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-400 font-bold text-[10px] border border-slate-300 dark:border-slate-700 cursor-pointer"
              title="Import song files (PDF, photo, text, ChordPro) — several at once"
            >
              <FileUp className="w-3 h-3" />
              <span>Import</span>
            </button>
            <button
              onClick={() => setEditor({ song: null })}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] cursor-pointer"
              title="Add a song: paste its lyrics"
            >
              <Plus className="w-3 h-3 stroke-[3]" />
              <span>Add</span>
            </button>
          </div>
          <input
            ref={importRef}
            type="file"
            multiple
            accept=".pdf,.txt,.cho,.chordpro,.pro,.png,.jpg,.jpeg,.webp,image/*,application/pdf,text/plain"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = '';
              if (files.length) setImportFiles(files);
            }}
          />
        </div>

        <div className="p-2.5 border-b border-slate-200 dark:border-slate-800/80">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 top-2.5" />
            <input
              ref={searchRef}
              type="text"
              role="searchbox"
              aria-label="Search songs"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matches[0]) selectSong(matches[0].song);
              }}
              placeholder="Search by song title  ( / )"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-md pl-8 pr-7 py-1.5 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
            />
            {query && (
              <button onClick={() => setQuery('')} className="absolute right-2 top-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer" title="Clear search">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-3">
          {loadError && <p className="text-[11px] text-rose-300 px-1">Songs can't be saved on this computer: {loadError}</p>}
          {!songs && <p className="text-[11px] text-slate-500 px-1">Opening your song library…</p>}

          {!query && tonightSongs.length > 0 && (
            <section aria-label="Tonight">
              <div className="flex items-center justify-between px-1 mb-1">
                <span className="text-[10px] font-black text-amber-400 uppercase tracking-wider">Tonight</span>
                <button onClick={() => persistTonight([])} className="text-[10px] text-slate-500 hover:text-slate-300">Clear</button>
              </div>
              <ol>{tonightSongs.map((s, i) => songRow(s, undefined, i + 1))}</ol>
            </section>
          )}

          {songs && (
            <section aria-label="Search results">
              <div className="px-1 mb-1 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                {query ? `${matches.length.toLocaleString()} found` : 'All songs'}
              </div>
              <ul>{matches.slice(0, MAX_RESULTS).map((m) => songRow(m.song, m.line))}</ul>
              {matches.length > MAX_RESULTS && (
                <p className="text-[10px] text-slate-500 px-1 pt-1">Showing the first {MAX_RESULTS}. Type more of the title to narrow it down.</p>
              )}
              {query && matches.length === 0 && <p className="text-[11px] text-slate-500 px-1">No song called “{query}”.</p>}
              {!query && library.length === 0 && <p className="text-[11px] text-slate-500 px-1">Your library is empty. Press Add and paste a song.</p>}
            </section>
          )}
        </div>

        <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3 text-[10px]">
          <button
            onClick={() => downloadLibraryBackup(library)}
            disabled={library.length === 0}
            className="flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 disabled:opacity-40 cursor-pointer"
            title="Save the whole library to one file (keep it safe, or move it to another computer)"
          >
            <Download className="w-3 h-3" />
            <span>Back up</span>
          </button>
          <button
            onClick={() => restoreRef.current?.click()}
            className="flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
            title="Bring songs back from a backup file"
          >
            <Upload className="w-3 h-3" />
            <span>Restore</span>
          </button>
          <input
            ref={restoreRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void handleRestore(file);
            }}
          />
        </div>
      </aside>

      {/* Column 2: the selected song */}
      <section className="flex-1 flex flex-col overflow-hidden" aria-label="Song">
        {/* Choir / LoveWorld Singers Intro Bumper Bar */}
        <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800/90 bg-slate-100/90 dark:bg-[#101320] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
              Ministering
            </span>
            <input
              type="text"
              aria-label="Ministering name"
              value={choirName}
              onChange={(e) => updateChoirName(e.target.value)}
              placeholder="LoveWorld Singers"
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md px-2.5 py-1 text-xs font-bold uppercase text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 w-44 sm:w-52"
            />
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={includeSongTitle}
                onChange={(e) => setIncludeSongTitle(e.target.checked)}
                className="rounded text-amber-500 focus:ring-amber-500"
              />
              <span>Include song title</span>
            </label>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewIntro((p) => !p)}
              aria-pressed={previewIntro}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                previewIntro
                  ? 'bg-indigo-100 dark:bg-indigo-600/25 text-indigo-800 dark:text-indigo-200 border-indigo-400/60'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
              title="Preview the Ministering intro plate before going live"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{previewIntro ? 'Previewing Intro' : 'Preview Intro'}</span>
            </button>
            <button
              type="button"
              onClick={pushChoirIntroLive}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-black transition shadow-md cursor-pointer ${
                isChoirIntroLive
                  ? 'bg-emerald-500 text-slate-950 ring-1 ring-emerald-300'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
              title="Display the Ministering intro plate on screen before lyrics start"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>{isChoirIntroLive ? 'INTRO ON AIR' : 'Show Intro Live'}</span>
            </button>
          </div>
        </div>

        {selected ? (
          <>
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d0f17] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm md:text-base truncate" title={selected.title}>
                  {selected.title}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {[selected.artist, `${slides.length} slides`].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => toggleTonight(selected)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    tonight.includes(selected.id)
                      ? 'bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400 dark:border-amber-500/40'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                  title="Keep this song at the top of the list for tonight's service"
                >
                  <Star className={`w-3.5 h-3.5 ${tonight.includes(selected.id) ? 'fill-current' : ''}`} />
                  <span>Tonight</span>
                </button>
                <button
                  onClick={() => setEditor({ song: selected })}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-700 dark:text-amber-400 font-bold text-xs border border-slate-300 dark:border-slate-700 cursor-pointer"
                  title="Edit this song"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => void handleDelete(selected)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 font-bold text-xs border border-rose-200 dark:border-rose-800/50 cursor-pointer"
                  title="Delete this song"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {(previewIntro || current) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 max-w-4xl">
                  <figure className="space-y-1">
                    <figcaption className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {previewIntro ? `Choir Intro — Strip (${state.ribbonHeight || '30%'})` : `Strip over the camera (${state.ribbonHeight || '30%'})`}
                    </figcaption>
                    <ScreenMonitor
                      state={{ ...state, displayMode: 'lower-third' }}
                      verse={previewIntro ? introItem : slideVerse(selected, current!)}
                    />
                  </figure>
                  <figure className="space-y-1">
                    <figcaption className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {previewIntro ? 'Choir Intro — Full screen' : 'Full screen'}
                    </figcaption>
                    <ScreenMonitor
                      state={{ ...state, displayMode: 'full' }}
                      verse={previewIntro ? introItem : slideVerse(selected, current!)}
                    />
                  </figure>
                </div>
              )}

              {sections.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5" aria-label="Jump to">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mr-1">Jump to</span>
                  {sections.map((base) => (
                    <button
                      key={base}
                      onClick={() => jumpTo(base)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wide border transition cursor-pointer ${
                        current && sectionBase(current.section) === base
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                      title={`Show the next ${base.toLowerCase()}`}
                    >
                      {base}
                    </button>
                  ))}
                </div>
              )}

              <ol className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-transparent divide-y divide-slate-200 dark:divide-slate-800/70 overflow-hidden" aria-label="Run-through">
                {slides.map((slide, i) => {
                  const isLive = i === liveIndex;
                  const isNext = liveIndex >= 0 ? i === liveIndex + 1 : i === at;
                  const startsPart = slide.section !== slides[i - 1]?.section;
                  return (
                    <li key={slide.id}>
                      <button
                        type="button"
                        onClick={() => goTo(i)}
                        className={`w-full text-left px-3 py-2 flex items-start gap-3 transition cursor-pointer ${
                          isLive
                            ? 'bg-emerald-50 dark:bg-emerald-500/15'
                            : i === at
                              ? 'bg-amber-50 dark:bg-amber-500/10'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        } ${startsPart && i > 0 ? 'border-t-2 border-t-slate-300 dark:border-t-slate-700' : ''}`}
                      >
                        <span className="w-28 shrink-0 text-[10px] font-black uppercase tracking-wide text-amber-700 dark:text-amber-300/80 pt-0.5 truncate">
                          {startsPart ? slide.section || '—' : ''}
                        </span>
                        <span className="flex-1 min-w-0 text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                          {slide.lines.map((l, j) => (
                            <span key={j} className="block">{l}</span>
                          ))}
                        </span>
                        {isLive ? (
                          <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 pt-0.5">● LIVE</span>
                        ) : (
                          isNext && <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 pt-0.5">NEXT</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p className="text-[11px] text-slate-500">Space shows the slide · → next · ← back · or click any line</p>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-xs">
            {songs ? 'Pick a song from the list, or press Add and paste one.' : 'Opening your song library…'}
          </div>
        )}
      </section>

      {editor && <SongEditor song={editor.song} library={library} state={state} onSave={(s) => void handleSaved(s)} onClose={() => setEditor(null)} />}
      {importFiles && (
        <SongImportDialog
          files={importFiles}
          library={library}
          onClose={() => setImportFiles(null)}
          onAdd={(added) => {
            void saveSongs(added, `${added.length} ${added.length === 1 ? 'song' : 'songs'} added`).then((ok) => {
              if (ok) setImportFiles(null);
            });
          }}
        />
      )}
    </div>
  );
};
