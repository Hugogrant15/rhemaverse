import React, { useState, useEffect } from 'react';
import { Search, Book, Play, Sparkles, Eye, ArrowRight, BookOpen, Layers } from 'lucide-react';
import { BIBLE_METADATA, getBookChaptersCount } from '../data/bibleMetadata';
import { fetchScripturePassage } from '../services/bibleService';
import { parseScriptureFromText } from '../utils/clientScriptureNlp';
import { StudioState } from '../stores/studioStore';
import { ManualScriptureDropdownBar } from './ManualScriptureDropdownBar';

interface BibleLibraryPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  onShowToast?: (msg: string) => void;
}

export const BibleLibraryPane: React.FC<BibleLibraryPaneProps> = ({ state, updateState, onShowToast }) => {
  const [fastSearchQuery, setFastSearchQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState('John');
  const [selectedChapter, setSelectedChapter] = useState(3);
  const [activeTranslation, setActiveTranslation] = useState(state.selectedTranslation || 'NIV');
  const [chapterVerses, setChapterVerses] = useState<Array<{ verse: number; text: string }>>([]);
  const [isLoadingChapter, setIsLoadingChapter] = useState(false);

  // Load verses for current book & chapter
  const loadChapterVerses = async (book: string, chapter: number, translation: string) => {
    setIsLoadingChapter(true);
    const versesToLoad = [1, 2, 3, 4, 5, 14, 15, 16, 17, 18, 19, 20];
    const loaded = await Promise.all(
      versesToLoad.map(async (v) => {
        const res = await fetchScripturePassage(book, chapter, v, translation);
        return { verse: v, text: res.text };
      })
    );
    setChapterVerses(loaded);
    setIsLoadingChapter(false);
  };

  useEffect(() => {
    loadChapterVerses(selectedBook, selectedChapter, activeTranslation);
  }, [selectedBook, selectedChapter, activeTranslation]);

  // Fast Command Bar Execution (e.g. user types "rom 8:28" and presses Enter)
  const handleFastSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fastSearchQuery.trim()) return;

    const parsed = parseScriptureFromText(fastSearchQuery);
    if (parsed) {
      setSelectedBook(parsed.book);
      setSelectedChapter(parsed.chapter);
      const tr = parsed.translation || activeTranslation;
      if (parsed.translation) setActiveTranslation(parsed.translation);

      const res = await fetchScripturePassage(parsed.book, parsed.chapter, parsed.startVerse, tr);
      const verified = {
        id: `${parsed.book}-${parsed.chapter}-${parsed.startVerse}-${tr}`.toLowerCase(),
        book: parsed.book,
        chapter: parsed.chapter,
        verse: parsed.startVerse,
        translation: tr,
        confidence: 100,
        text: res.text
      };

      updateState({
        activeVerse: verified,
        selectedTranslation: tr,
        isOnAir: true,
        isTextCleared: false,
        isBlackout: false
      });

      onShowToast?.(`⚡ LIVE: ${parsed.book} ${parsed.chapter}:${parsed.startVerse} (${tr})`);
      setFastSearchQuery('');
    } else {
      onShowToast?.(`Could not parse "${fastSearchQuery}". Try e.g. "Romans 8:28" or "John 3:16"`);
    }
  };

  const handlePushVerseLive = async (verseNum: number, text: string) => {
    const verified = {
      id: `${selectedBook}-${selectedChapter}-${verseNum}-${activeTranslation}`.toLowerCase(),
      book: selectedBook,
      chapter: selectedChapter,
      verse: verseNum,
      translation: activeTranslation,
      confidence: 100,
      text
    };

    updateState({
      activeVerse: verified,
      selectedTranslation: activeTranslation,
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });

    onShowToast?.(`⚡ LIVE: ${selectedBook} ${selectedChapter}:${verseNum} (${activeTranslation})`);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0c0e14] text-slate-100 select-none">
      {/* 1. Top Header & Fast Command Bar */}
      <div className="p-3 border-b border-slate-800/80 bg-[#0f1118] space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center font-bold">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-100 uppercase tracking-wider">Manual Scripture Library</h2>
              <p className="text-[10px] text-slate-400">Direct Bible lookup without microphone voice capture</p>
            </div>
          </div>

          <span className="text-[10px] font-mono text-slate-500">66 Books · Genesis to Revelation</span>
        </div>

        {/* Fast Command Input Bar */}
        <form onSubmit={handleFastSearchSubmit} className="relative">
          <Search className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Type any reference & hit Enter (e.g. 'Romans 8:28', 'Psalm 23:1', '2 Cor 5:17 KJV')..."
            value={fastSearchQuery}
            onChange={(e) => setFastSearchQuery(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-24 py-2 text-xs text-slate-100 font-semibold placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition shadow"
          >
            Go Live (↵)
          </button>
        </form>

        {/* 2. Space-Saving Compact Dropdowns Bar */}
        <ManualScriptureDropdownBar
          state={state}
          updateState={updateState}
          onShowToast={onShowToast}
        />
      </div>

      {/* 3. Chapter Verses Reader & Staging Deck */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#0a0c10]">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-amber-300">
              {selectedBook} Chapter {selectedChapter}
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-mono font-bold">
              {activeTranslation}
            </span>
          </div>
          <span className="text-xs text-slate-400 font-medium">Click any verse below to Project Live</span>
        </div>

        {/* Verses Grid */}
        <div className="space-y-2">
          {chapterVerses.map(({ verse, text }) => {
            const isLive =
              state.isOnAir &&
              state.activeVerse?.book === selectedBook &&
              state.activeVerse?.chapter === selectedChapter &&
              state.activeVerse?.verse === verse;

            return (
              <div
                key={verse}
                className={`p-3 rounded-xl border transition-all flex items-start justify-between gap-3 group cursor-pointer ${
                  isLive
                    ? 'bg-emerald-950/40 border-emerald-500/60 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-500/30'
                    : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-800/60 hover:border-slate-700'
                }`}
                onClick={() => handlePushVerseLive(verse, text)}
              >
                <div className="flex items-start gap-2.5 flex-1">
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                      isLive ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-amber-400'
                    }`}
                  >
                    {verse}
                  </span>
                  <p className="text-xs md:text-sm text-slate-100 font-medium leading-relaxed">
                    {text}
                  </p>
                </div>

                <div className="shrink-0 flex items-center gap-1.5">
                  {isLive ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-wider animate-pulse">
                      ● ON AIR
                    </span>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePushVerseLive(verse, text);
                      }}
                      className="opacity-0 group-hover:opacity-100 flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition shadow"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>Push Live</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};