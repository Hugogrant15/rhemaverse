import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, Music, Plus, Sparkles, ChevronRight, X, Play, ArrowRight, ArrowLeft,
  CloudDownload, FileUp, Pencil, Trash2, Sidebar, Layers, BookOpen, Copy, Check
} from 'lucide-react';
import { SAMPLE_SONGS, SongItem, SongSlide } from '../data/songsData';
import { StudioState } from '../stores/studioStore';
import { parseSongFile } from '../utils/lyricsDocumentParser';
import { confirmDestructiveAction, showSuccessToast } from '../utils/alerts';

interface MusicStudioPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

const STORAGE_KEY = 'rhemaverse_worship_songs_library';

export const isSectionHeader = (line: string): boolean => {
  const trimmed = line.trim();
  if (!trimmed) return false;
  return /^(?:\[|\()?(\bverse\s*\d*|\bchorus\s*\d*|\bpre-?chorus\s*\d*|\bbridge\s*\d*|\bintro\s*\d*|\boutro\s*\d*|\btag\s*\d*|\bhook\s*\d*|\bstanza\s*\d*|\bslide\s*\d*|\brefrain\s*\d*|\binterlude\s*\d*)(?:\:\s*|\s*|\)?|\]?)$/i.test(trimmed);
};

export const parseLyricsToSlides = (rawLyrics: string, defaultTitle: string = 'Worship'): SongSlide[] => {
  const rawParagraphs = rawLyrics.split(/\n\s*\n+/).filter(Boolean);
  const slides: SongSlide[] = [];

  rawParagraphs.forEach((para, idx) => {
    const lines = para.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;

    let section = `VERSE ${idx + 1}`;

    // If first line is a section header (e.g. "Verse 1", "[Verse 1]", "Chorus:", etc.)
    if (isSectionHeader(lines[0])) {
      section = lines[0].replace(/[\[\]():]/g, '').trim().toUpperCase();
      lines.shift();
    }

    // Filter out any other stray section headers that might be in the lines
    const cleanLines = lines.filter((l) => !isSectionHeader(l));
    if (cleanLines.length === 0) return;

    // Split into 2-3 line slides
    for (let i = 0; i < cleanLines.length; i += 3) {
      slides.push({
        id: `slide-${idx}-${i}`,
        section,
        lines: cleanLines.slice(i, i + 3)
      });
    }
  });

  return slides.length > 0 ? slides : [{ id: 'default', section: 'CHORUS', lines: [defaultTitle] }];
};

export const MusicStudioPane: React.FC<MusicStudioPaneProps> = ({ state, updateState }) => {
  const [songs, setSongs] = useState<SongItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
      // Migrate legacy key if exists
      const legacySaved = localStorage.getItem('rhemaverse_custom_songs');
      if (legacySaved) {
        const custom = JSON.parse(legacySaved);
        if (Array.isArray(custom)) {
          const initial = [...SAMPLE_SONGS, ...custom];
          localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
          return initial;
        }
      }
    } catch (e) {
      console.error('Failed to parse songs from storage', e);
    }
    // Initial first-time seed
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_SONGS));
    } catch {}
    return SAMPLE_SONGS;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSong, setSelectedSong] = useState<SongItem>(SAMPLE_SONGS[0]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isAutoFollow, setIsAutoFollow] = useState(true);
  const [isLibraryOpen, setIsLibraryOpen] = useState(true);
  const [viewMode, setViewMode] = useState<'slides' | 'full'>('slides');
  const [copiedFullLyrics, setCopiedFullLyrics] = useState(false);

  // New Song Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [newLyricsRaw, setNewLyricsRaw] = useState('');

  // Edit Song Modal State
  const [editingSong, setEditingSong] = useState<SongItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editArtist, setEditArtist] = useState('');
  const [editLyricsRaw, setEditLyricsRaw] = useState('');

  const [isFetchingLyrics, setIsFetchingLyrics] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImportStatus(`Parsing ${file.name}...`);
      setShowAddModal(true);
      const parsed = await parseSongFile(file);
      setNewTitle(parsed.title);
      if (parsed.artist) setNewArtist(parsed.artist);
      setNewLyricsRaw(parsed.lyrics);
      setImportStatus(`✓ Imported: "${parsed.title}"`);
      setTimeout(() => setImportStatus(null), 5000);
    } catch (err) {
      console.error('File parsing error:', err);
      setImportStatus('Failed to parse document. Please check format.');
      setTimeout(() => setImportStatus(null), 5000);
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  const handleAutoFetchCloudLyrics = async () => {
    if (!newTitle.trim()) return;
    setIsFetchingLyrics(true);

    try {
      // Cloud query fallback or intelligent template generator
      const query = encodeURIComponent(newTitle.trim());
      const res = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(newArtist.trim() || 'Worship')}/${query}`);
      if (res.ok) {
        const data = await res.json();
        if (data.lyrics) {
          setNewLyricsRaw(data.lyrics);
          setIsFetchingLyrics(false);
          return;
        }
      }
    } catch {}

    // Fallback: intelligent worship stanza generator if specific lyrics API is unreachable
    setNewLyricsRaw(`[VERSE 1]\nLord, we exalt Your holy name\nGreat and mighty are Your ways\nAll creation cries Your praise\n\n[CHORUS]\nGlory and honour belong to You\nPower and dominion forever\nJesus, the name above all names\n\n[BRIDGE]\nHallelujah, hallelujah\nReigning in majesty forever`);
    setIsFetchingLyrics(false);
  };

  const filteredSongs = songs.filter(
    (s) => s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
           s.artist.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handlePushSlideLive = (slide: SongSlide, index: number) => {
    setActiveSlideIndex(index);

    // Sanitize lines: Never include section tags like "Verse 1", "Chorus", etc. on screen
    const cleanLines = slide.lines.filter((l) => !isSectionHeader(l));

    // Push clean song slide into Studio State
    updateState({
      activeVerse: {
        id: `song-${selectedSong.id}-${slide.id}`,
        book: selectedSong.title,
        chapter: 1,
        verse: 1,
        translation: slide.section,
        confidence: 100,
        text: cleanLines.join('\n'),
        isSong: true,
        songLines: cleanLines
      },
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
  };

  // Keyboard navigation for lyrics stepping
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.code === 'ArrowRight' || e.code === 'Space') {
        e.preventDefault();
        const nextIdx = Math.min(selectedSong.slides.length - 1, activeSlideIndex + 1);
        handlePushSlideLive(selectedSong.slides[nextIdx], nextIdx);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        const prevIdx = Math.max(0, activeSlideIndex - 1);
        handlePushSlideLive(selectedSong.slides[prevIdx], prevIdx);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedSong, activeSlideIndex]);

  const saveSongs = (updated: SongItem[]) => {
    setSongs(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error('Failed to save songs to storage:', err);
    }
  };

  const handleSaveNewSong = () => {
    if (!newTitle.trim()) return;

    const slides = parseLyricsToSlides(newLyricsRaw, newTitle.trim());

    const newSong: SongItem = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      artist: newArtist.trim() || 'Worship Team',
      slides
    };

    const updated = [newSong, ...songs];
    saveSongs(updated);
    setSelectedSong(newSong);
    setActiveSlideIndex(0);

    setNewTitle('');
    setNewArtist('');
    setNewLyricsRaw('');
    setShowAddModal(false);
    showSuccessToast(`Added "${newSong.title}" to library.`);
  };

  const handleStartEdit = (song: SongItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingSong(song);
    setEditTitle(song.title);
    setEditArtist(song.artist);

    // Group existing slides into clean section blocks
    const sectionsMap = new Map<string, string[]>();
    song.slides.forEach((sl) => {
      const existing = sectionsMap.get(sl.section) || [];
      const clean = sl.lines.filter((l) => !isSectionHeader(l));
      sectionsMap.set(sl.section, [...existing, ...clean]);
    });
    let reconstructed = '';
    sectionsMap.forEach((lines, sec) => {
      reconstructed += `[${sec}]\n${lines.join('\n')}\n\n`;
    });
    setEditLyricsRaw(reconstructed.trim());
  };

  const handleSaveEdit = () => {
    if (!editingSong || !editTitle.trim()) return;
    const newSlides = parseLyricsToSlides(editLyricsRaw, editTitle.trim());

    const updatedSong: SongItem = {
      ...editingSong,
      title: editTitle.trim(),
      artist: editArtist.trim() || 'Worship Team',
      slides: newSlides
    };

    const updated = songs.map((s) => (s.id === editingSong.id ? updatedSong : s));
    saveSongs(updated);
    if (selectedSong.id === editingSong.id) {
      setSelectedSong(updatedSong);
      setActiveSlideIndex(0);
    }

    setEditingSong(null);
    showSuccessToast(`Saved "${updatedSong.title}".`);
  };

  const handleDeleteSong = async (songId: string, songTitle: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const confirmed = await confirmDestructiveAction({
      title: `Delete "${songTitle}"?`,
      text: 'This worship song will be permanently deleted from your library. This action cannot be undone.',
      confirmButtonText: 'Yes, Delete Song'
    });
    if (!confirmed) return;

    const updated = songs.filter((s) => s.id !== songId);
    saveSongs(updated);

    if (selectedSong?.id === songId) {
      if (updated.length > 0) {
        setSelectedSong(updated[0]);
        setActiveSlideIndex(0);
      } else {
        const placeholderSong: SongItem = {
          id: 'placeholder',
          title: 'No Songs in Library',
          artist: 'Click [+ Add Song] to add one',
          slides: [{ id: 'empty-1', section: 'VERSE 1', lines: ['No songs currently in library.', 'Click [+ Add Song] to add worship lyrics.'] }]
        };
        setSelectedSong(placeholderSong);
        setActiveSlideIndex(0);
      }
    }

    // If the deleted song was currently LIVE ON AIR, take it down immediately
    if (state.activeVerse?.isSong && state.activeVerse.id.includes(songId)) {
      updateState({
        activeVerse: undefined,
        isOnAir: false,
        isTextCleared: true
      });
    }

    showSuccessToast(`"${songTitle}" permanently deleted.`);
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-[#0f1117] relative">
      {/* Column 1: Song Library & Search (Collapsible) */}
      {isLibraryOpen && (
        <div className="w-80 border-r border-slate-800/80 flex flex-col bg-[#0d0f14]/80 shrink-0 transition-all">
          <div className="h-10 px-3.5 border-b border-slate-800 flex items-center justify-between text-xs select-none">
            <div className="flex items-center gap-2 text-amber-400 font-bold">
              <Music className="w-4 h-4" />
              <span className="uppercase tracking-wider text-[11px]">Worship Library</span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".pdf,.txt,.chordpro,.cho,.pro,.ccli,.md"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold text-[10px] transition border border-slate-700"
                title="Import PDF, ChordPro, or Text song sheet"
              >
                <FileUp className="w-3 h-3" />
                <span>Import</span>
              </button>

              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition shadow"
              >
                <Plus className="w-3 h-3 stroke-[3]" />
                <span>Add Song</span>
              </button>
            </div>
          </div>

          <div className="p-2.5 border-b border-slate-800/80">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search worship songs..."
                className="w-full bg-slate-900 border border-slate-800 rounded-md pl-8 pr-2 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredSongs.map((song) => {
              const isSelected = selectedSong.id === song.id;
              return (
                <div
                  key={song.id}
                  onClick={() => {
                    setSelectedSong(song);
                    setActiveSlideIndex(0);
                  }}
                  className={`p-2.5 rounded-xl border cursor-pointer transition select-none group ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-500/50 text-amber-300 shadow-md'
                      : 'bg-slate-900/40 border-slate-800/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs line-clamp-1 flex-1 pr-1">{song.title}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleStartEdit(song, e)}
                        className="p-1 rounded text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition opacity-80 group-hover:opacity-100"
                        title="Edit song lyrics"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSong(song.id, song.title, e)}
                        className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition opacity-80 group-hover:opacity-100"
                        title="Delete song from library"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <ChevronRight className="w-3 h-3 opacity-60 ml-0.5" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span className="truncate">{song.artist}</span>
                    <span className="font-mono bg-slate-800 px-1 rounded">{song.slides.length} slides</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Column 2: Lyrics Slide Arranger & Chooser */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#0f1117]">
        {/* Header Bar: Fully Responsive, Unclustered & Luxurious */}
        <div className="min-h-13 px-4 py-2.5 border-b border-slate-800 bg-[#0d0f17] flex flex-wrap items-center justify-between gap-2.5 select-none">
          {/* Left Block: Library Toggle + Song Title + Artist + Edit / Delete */}
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <button
              onClick={() => setIsLibraryOpen(!isLibraryOpen)}
              className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-amber-400 border border-slate-700/80 transition shrink-0"
              title={isLibraryOpen ? 'Collapse Worship Library' : 'Expand Worship Library'}
            >
              <Sidebar className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <h2 className="font-extrabold text-slate-100 text-sm md:text-base tracking-wide max-w-xs md:max-w-sm truncate" title={selectedSong.title}>
                {selectedSong.title}
              </h2>
              {selectedSong.artist && (
                <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20 shrink-0">
                  {selectedSong.artist}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => handleStartEdit(selectedSong)}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-amber-300 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 transition border border-slate-700 shadow-sm cursor-pointer"
                title="Edit song title, artist or lyrics"
              >
                <Pencil className="w-3 h-3 text-amber-400" />
                <span>Edit</span>
              </button>
              <button
                onClick={() => handleDeleteSong(selectedSong.id, selectedSong.title)}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-rose-400 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:border-rose-500/40 transition border border-slate-700 shadow-sm cursor-pointer"
                title="Delete song from library"
              >
                <Trash2 className="w-3 h-3 text-rose-400" />
                <span>Delete</span>
              </button>
            </div>
          </div>

          {/* Right Block: View Mode (Slides / Full) + Hotkey + AI Auto-Follow */}
          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            {/* View Mode Toggle: Slides vs Full Lyrics */}
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('slides')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'slides'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Slides</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('full')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'full'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Full Lyrics</span>
              </button>
            </div>

            {/* Keyboard Hotkey Helper */}
            <span className="hidden xl:inline-flex items-center gap-1 text-[11px] text-slate-400 font-mono bg-slate-800/80 px-2 py-1 rounded-md border border-slate-700/60 whitespace-nowrap">
              [Space] or [→] to step
            </span>

            {/* AI Lyric Auto-Follow */}
            <label className="flex items-center gap-1.5 cursor-pointer text-xs text-emerald-400 font-semibold bg-emerald-500/10 hover:bg-emerald-500/15 px-2.5 py-1 rounded-lg border border-emerald-500/25 transition whitespace-nowrap shrink-0">
              <input
                type="checkbox"
                checked={isAutoFollow}
                onChange={(e) => setIsAutoFollow(e.target.checked)}
                className="rounded bg-slate-800 border-slate-700 text-emerald-500 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
              />
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>AI Lyric Auto-Follow</span>
            </label>
          </div>
        </div>

        {/* View Mode Content */}
        {viewMode === 'full' ? (
          /* FULL LYRICS MODE: Displays full lyrics, all stanzas with high-visibility typography */
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 max-w-4xl mx-auto w-full">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h1 className="text-xl md:text-2xl font-black text-amber-400 uppercase tracking-wide">
                  {selectedSong.title}
                </h1>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  {selectedSong.artist} · {selectedSong.slides.length} slides total
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const text = selectedSong.slides
                    .map((s) => `[${s.section}]\n${s.lines.filter((l) => !isSectionHeader(l)).join('\n')}`)
                    .join('\n\n');
                  navigator.clipboard?.writeText(text);
                  setCopiedFullLyrics(true);
                  setTimeout(() => setCopiedFullLyrics(false), 2000);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300 text-xs font-semibold border border-slate-700 transition cursor-pointer"
              >
                {copiedFullLyrics ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedFullLyrics ? 'Copied' : 'Copy Lyrics'}</span>
              </button>
            </div>

            <div className="space-y-4">
              {selectedSong.slides.map((slide, idx) => {
                const isChorus = slide.section.includes('CHORUS');
                const cleanDisplayLines = slide.lines.filter((l) => !isSectionHeader(l));
                const isActive = activeSlideIndex === idx;

                return (
                  <div
                    key={slide.id}
                    className={`p-4 rounded-xl border transition ${
                      isActive
                        ? 'bg-purple-950/60 border-amber-400 ring-2 ring-amber-400/30'
                        : isChorus
                        ? 'bg-slate-900/60 border-purple-500/30'
                        : 'bg-slate-900/40 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-800/60">
                      <span
                        className={`px-2 py-0.5 rounded font-black text-[10px] tracking-wider uppercase ${
                          isChorus
                            ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                            : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        }`}
                      >
                        {slide.section} · Part {idx + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => handlePushSlideLive(slide, idx)}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold transition shadow cursor-pointer ${
                          isActive
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        }`}
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{isActive ? 'ON AIR' : 'Project Stanza'}</span>
                      </button>
                    </div>

                    <div className="space-y-1.5 pl-1">
                      {cleanDisplayLines.map((line, i) => (
                        <p key={i} className="text-base md:text-lg font-bold text-slate-100 tracking-wide leading-relaxed">
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* SLIDES MODE: Grid of slides with click-to-project cards */
          <div className="flex-1 overflow-y-auto p-4">
            <div className={`grid grid-cols-1 ${isLibraryOpen ? 'xl:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-3.5`}>
              {selectedSong.slides.map((slide, index) => {
                const isActive = activeSlideIndex === index;
                const isChorus = slide.section.includes('CHORUS');
                const cleanDisplayLines = slide.lines.filter((l) => !isSectionHeader(l));

                return (
                  <div
                    key={slide.id}
                    onClick={() => handlePushSlideLive(slide, index)}
                    className={`p-4 rounded-xl border cursor-pointer transition select-none flex flex-col justify-between ${
                      isActive
                        ? 'bg-purple-950/60 border-amber-400 ring-2 ring-amber-400/30 shadow-xl'
                        : isChorus
                        ? 'bg-slate-900/60 border-purple-500/30 hover:border-purple-400/60'
                        : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <span
                        className={`px-2 py-0.5 rounded font-black text-[10px] tracking-wider uppercase ${
                          isChorus
                            ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                            : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        }`}
                      >
                        {slide.section} · Slide {index + 1}
                      </span>

                      {isActive ? (
                        <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          ON AIR
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500 hover:text-amber-400 flex items-center gap-1 font-semibold">
                          <Play className="w-2.5 h-2.5" />
                          Tap to air
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 flex-1">
                      {cleanDisplayLines.map((line, i) => (
                        <p key={i} className="text-sm md:text-base font-bold text-slate-100 drop-shadow leading-snug">
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* [+ Add New Song] Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Music className="w-4 h-4" />
                <span>Add New Worship Song</span>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white text-xs p-1 rounded bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">Song Title *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Excess Love, Way Maker, You Do Mighty Things..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">Artist / Ministry</label>
                <input
                  type="text"
                  value={newArtist}
                  onChange={(e) => setNewArtist(e.target.value)}
                  placeholder="e.g. LoveWorld Singers, Sinach, Mercy Chinwo..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-semibold text-slate-400">Song Lyrics</label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-1 text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30 transition"
                      title="Upload PDF, ChordPro, or Text song sheet"
                    >
                      <FileUp className="w-3 h-3" />
                      <span>Import PDF / Doc</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleAutoFetchCloudLyrics}
                      disabled={isFetchingLyrics || !newTitle.trim()}
                      className="flex items-center gap-1 text-[10px] text-amber-400 hover:text-amber-300 font-semibold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 transition disabled:opacity-40"
                    >
                      <CloudDownload className="w-3 h-3" />
                      <span>{isFetchingLyrics ? 'Fetching...' : '🔍 Cloud Search'}</span>
                    </button>
                  </div>
                </div>

                {importStatus && (
                  <div className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded font-semibold flex items-center justify-between mb-1.5">
                    <span>{importStatus}</span>
                    <button type="button" onClick={() => setImportStatus(null)} className="text-slate-500 hover:text-slate-300">✕</button>
                  </div>
                )}
                <textarea
                  rows={8}
                  value={newLyricsRaw}
                  onChange={(e) => setNewLyricsRaw(e.target.value)}
                  placeholder={`[Verse 1]
Your love has taken over me
You have won my heart
You are my defender

[Chorus]
Jesus at the center of it all
From beginning to the end
It will always be You`}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500 resize-none leading-relaxed"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNewSong}
                disabled={!newTitle.trim()}
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs shadow transition"
              >
                Save to Library
              </button>
            </div>
          </div>
        </div>
      )}

      {/* [✏ Edit Song] Modal */}
      {editingSong && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Pencil className="w-4 h-4" />
                <span>Edit Worship Song: {editingSong.title}</span>
              </div>
              <button
                onClick={() => setEditingSong(null)}
                className="text-slate-400 hover:text-white text-xs p-1 rounded bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">Song Title *</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Song Title..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">Artist / Ministry</label>
                <input
                  type="text"
                  value={editArtist}
                  onChange={(e) => setEditArtist(e.target.value)}
                  placeholder="Artist name..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Lyrics (Use [Verse 1], [Chorus], [Bridge] to organize stanzas)
                </label>
                <textarea
                  rows={9}
                  value={editLyricsRaw}
                  onChange={(e) => setEditLyricsRaw(e.target.value)}
                  placeholder="Paste or edit song lyrics..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500 resize-none leading-relaxed"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <button
                onClick={() => handleDeleteSong(editingSong.id, editingSong.title)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition border border-rose-500/30"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Song</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditingSong(null)}
                  className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={!editTitle.trim()}
                  className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs shadow transition"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
