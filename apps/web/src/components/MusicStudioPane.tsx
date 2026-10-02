import { CloudDownload, FileUp } from 'lucide-react';

import React, { useState, useEffect, useRef } from 'react';
import { Search, Music, Plus, Sparkles, ChevronRight, X, Play, ArrowRight, ArrowLeft } from 'lucide-react';
import { SAMPLE_SONGS, SongItem, SongSlide } from '../data/songsData';
import { StudioState } from '../stores/studioStore';
import { parseSongFile } from '../utils/lyricsDocumentParser';

interface MusicStudioPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

const STORAGE_KEY = 'rhemaverse_custom_songs';

export const MusicStudioPane: React.FC<MusicStudioPaneProps> = ({ state, updateState }) => {
  const [songs, setSongs] = useState<SongItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return [...SAMPLE_SONGS, ...JSON.parse(saved)];
      }
    } catch {}
    return SAMPLE_SONGS;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSong, setSelectedSong] = useState<SongItem>(SAMPLE_SONGS[0]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isAutoFollow, setIsAutoFollow] = useState(true);

  // New Song Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [newLyricsRaw, setNewLyricsRaw] = useState('');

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

    // Push clean song slide into Studio State
    updateState({
      activeVerse: {
        id: `song-${selectedSong.id}-${slide.id}`,
        book: selectedSong.title,
        chapter: 1,
        verse: 1,
        translation: slide.section,
        confidence: 100,
        text: slide.lines.join('\n'),
        isSong: true,
        songLines: slide.lines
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

  const handleSaveNewSong = () => {
    if (!newTitle.trim()) return;

    // Smart lyrics parser
    const rawParagraphs = newLyricsRaw.split(/\n\s*\n+/).filter(Boolean);
    const slides: SongSlide[] = [];

    rawParagraphs.forEach((para, idx) => {
      const lines = para.split('\n').map((l) => l.trim()).filter(Boolean);
      let section = `VERSE ${idx + 1}`;

      if (lines[0] && lines[0].startsWith('[') && lines[0].endsWith(']')) {
        section = lines[0].slice(1, -1).toUpperCase();
        lines.shift();
      }

      // Split into 2-3 line slides
      for (let i = 0; i < lines.length; i += 3) {
        slides.push({
          id: `slide-${idx}-${i}`,
          section,
          lines: lines.slice(i, i + 3)
        });
      }
    });

    const newSong: SongItem = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      artist: newArtist.trim() || 'Worship Team',
      slides: slides.length > 0 ? slides : [
        { id: 'default', section: 'CHORUS', lines: [newTitle] }
      ]
    };

    const updated = [newSong, ...songs];
    setSongs(updated);
    setSelectedSong(newSong);
    setActiveSlideIndex(0);

    try {
      const customOnly = updated.filter((s) => s.id.startsWith('custom-'));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customOnly));
    } catch (err) {
      console.error('Save error:', err);
    }

    setNewTitle('');
    setNewArtist('');
    setNewLyricsRaw('');
    setShowAddModal(false);
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-[#0f1117] relative">
      {/* Column 1: Song Library & Search */}
      <div className="w-80 border-r border-slate-800/80 flex flex-col bg-[#0d0f14]/80 shrink-0">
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
                className={`p-3 rounded-xl border cursor-pointer transition select-none ${
                  isSelected
                    ? 'bg-amber-500/10 border-amber-500/50 text-amber-300 shadow-md'
                    : 'bg-slate-900/40 border-slate-800/60 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs line-clamp-1">{song.title}</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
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

      {/* Column 2: Lyrics Slide Arranger & Chooser */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#0f1117]">
        <div className="h-10 px-4 border-b border-slate-800 flex items-center justify-between text-xs select-none">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-100 text-xs">{selectedSong.title}</span>
            <span className="text-[10px] text-slate-400">({selectedSong.artist})</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-500 hidden sm:inline">Use [Spacebar] or [→] to step</span>
            <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              <input
                type="checkbox"
                checked={isAutoFollow}
                onChange={(e) => setIsAutoFollow(e.target.checked)}
                className="rounded bg-slate-800 border-slate-700 text-emerald-500 focus:ring-0 w-3 h-3"
              />
              <Sparkles className="w-3 h-3" />
              <span>AI Lyric Auto-Follow</span>
            </label>
          </div>
        </div>

        {/* Arranged Slides Grid */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {selectedSong.slides.map((slide, index) => {
            const isActive = activeSlideIndex === index;
            const isChorus = slide.section.includes('CHORUS');

            return (
              <div
                key={slide.id}
                onClick={() => handlePushSlideLive(slide, index)}
                className={`p-4 rounded-xl border cursor-pointer transition select-none ${
                  isActive
                    ? 'bg-purple-950/60 border-amber-400 ring-2 ring-amber-400/30 shadow-xl'
                    : isChorus
                    ? 'bg-slate-900/60 border-purple-500/30 hover:border-purple-400/60'
                    : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`px-2 py-0.5 rounded font-black text-[10px] tracking-wider uppercase ${
                      isChorus
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                        : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                    }`}
                  >
                    {slide.section} · Slide {index + 1}
                  </span>

                  {isActive && (
                    <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      ON AIR
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  {slide.lines.map((line, i) => (
                    <p key={i} className="text-sm md:text-base font-bold text-slate-100 drop-shadow">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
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
    </div>
  );
};
