import React, { useState, useEffect } from 'react';
import { Search, Book, Play, Sparkles, Eye, ArrowRight, BookOpen, Layers, Loader2 } from 'lucide-react';
import { BIBLE_METADATA, getBookChaptersCount, CanonicalBibleBook, normalizeBibleBook, isCanonicalBibleBook } from '../data/bibleMetadata';
import { fetchScripturePassage, fetchChapterVerses } from '../services/bibleService';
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
  const selectedBook: CanonicalBibleBook = state.bibleNavigation?.book || 'Genesis';
  const selectedChapter = state.bibleNavigation?.chapter || 1;
  const activeTranslation = state.bibleNavigation?.translation || state.selectedTranslation || 'KJV';
  const [chapterVerses, setChapterVerses] = useState<Array<{ verse: number; text: string }>>([]);
  const [isLoadingChapter, setIsLoadingChapter] = useState(false);

  // Automatically sync book and chapter when studio active or voice-detected scripture changes
  useEffect(() => {
    const target = state.activeVerse || state.stagedVerse;
    if (target && !target.isSong && !target.isAnnouncement && !target.isGiving && !target.isTimer && !target.isPledgeTracker) {
      const normBook = normalizeBibleBook(target.book);
      if (normBook && (normBook !== state.bibleNavigation?.book || target.chapter !== state.bibleNavigation?.chapter)) {
        updateState((prev) => ({
          ...prev,
          bibleNavigation: {
            book: normBook,
            chapter: target.chapter || 1,
            verse: target.verse || 1,
            translation: target.translation || prev.selectedTranslation || 'KJV'
          }
        }));
      }
    }
  }, [
    state.activeVerse?.id,
    state.activeVerse?.book,
    state.activeVerse?.chapter,
    state.activeVerse?.isSong,
    state.stagedVerse?.id
  ]);

  // Load ALL verses for current book & chapter without 20-verse limitation
  const loadChapterVerses = async (book: string, chapter: number, translation: string) => {
    setIsLoadingChapter(true);
    try {
      const loaded = await fetchChapterVerses(book, chapter, translation);
      setChapterVerses(loaded);
    } catch (err) {
      console.error('Failed to load chapter verses:', err);
    } finally {
      setIsLoadingChapter(false);
    }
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
      const normBook = normalizeBibleBook(parsed.book) || 'Genesis';
      const tr = parsed.translation || activeTranslation;

      const res = await fetchScripturePassage(normBook, parsed.chapter, parsed.startVerse, tr);
      if (res.source === 'not_found' || !res.text) {
        onShowToast?.(`⚠️ ${res.error || `Citation not found: ${normBook} ${parsed.chapter}:${parsed.startVerse}`}`);
        return;
      }

      const verified = {
        id: `${normBook}-${parsed.chapter}-${parsed.startVerse}-${tr}`.toLowerCase(),
        book: normBook,
        chapter: parsed.chapter,
        verse: parsed.startVerse,
        translation: tr,
        confidence: 100,
        text: res.text
      };

      if (!state.isAutoLive) {
        // Supervised Mode: Stage safely into Preview Deck, do NOT push live!
        updateState((prev) => ({
          ...prev,
          stagedVerse: verified,
          selectedTranslation: tr,
          bibleNavigation: {
            book: normBook,
            chapter: parsed.chapter,
            verse: parsed.startVerse,
            translation: tr
          }
        }));
        onShowToast?.(`🛡 STAGED: ${normBook} ${parsed.chapter}:${parsed.startVerse} (${tr}) · Click Accept or Press Space to Project`);
      } else {
        // Auto-live Mode: Goes immediately to projection
        updateState((prev) => ({
          ...prev,
          activeVerse: verified,
          stagedVerse: null,
          selectedTranslation: tr,
          bibleNavigation: {
            book: normBook,
            chapter: parsed.chapter,
            verse: parsed.startVerse,
            translation: tr
          },
          isOnAir: true,
          isTextCleared: false,
          isBlackout: false,
          detectedAlert: null
        }));
        onShowToast?.(`⚡ LIVE: ${normBook} ${parsed.chapter}:${parsed.startVerse} (${tr})`);
      }
      setFastSearchQuery('');
    } else {
      onShowToast?.(`Could not parse "${fastSearchQuery}". Try e.g. "Romans 8:28" or "John 3:16"`);
    }
  };

  const handlePushVerseLive = async (verseNum: number, text: string) => {
    if (!text) {
      onShowToast?.(`⚠️ Verse text is empty or unavailable.`);
      return;
    }

    const verified = {
      id: `${selectedBook}-${selectedChapter}-${verseNum}-${activeTranslation}`.toLowerCase(),
      book: selectedBook,
      chapter: selectedChapter,
      verse: verseNum,
      translation: activeTranslation,
      confidence: 100,
      text
    };

    if (!state.isAutoLive) {
      // Supervised Mode: Stage safely into Preview Deck
      updateState((prev) => ({
        ...prev,
        stagedVerse: verified,
        selectedTranslation: activeTranslation,
        bibleNavigation: {
          ...prev.bibleNavigation,
          book: selectedBook,
          chapter: selectedChapter,
          verse: verseNum,
          translation: activeTranslation
        }
      }));
      onShowToast?.(`🛡 STAGED: ${selectedBook} ${selectedChapter}:${verseNum} (${activeTranslation}) · Click Accept or Press Space to Project`);
    } else {
      // Auto-live Mode: Goes live immediately
      updateState((prev) => ({
        ...prev,
        activeVerse: verified,
        stagedVerse: null,
        selectedTranslation: activeTranslation,
        bibleNavigation: {
          ...prev.bibleNavigation,
          book: selectedBook,
          chapter: selectedChapter,
          verse: verseNum,
          translation: activeTranslation
        },
        isOnAir: true,
        isTextCleared: false,
        isBlackout: false,
        detectedAlert: null
      }));
      onShowToast?.(`⚡ LIVE: ${selectedBook} ${selectedChapter}:${verseNum} (${activeTranslation})`);
    }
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
            {state.isAutoLive ? 'Go Live (↵)' : 'Stage Verse (↵)'}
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
            {chapterVerses.length > 0 && (
              <span className="text-xs px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 font-mono font-semibold border border-slate-700/60">
                {chapterVerses.length} {chapterVerses.length === 1 ? 'Verse' : 'Verses'}
              </span>
            )}
          </div>
          <span className="text-xs text-slate-400 font-medium">
            Click any verse below to {state.isAutoLive ? 'Project Live' : 'Stage in Preview'}
          </span>
        </div>

        {/* Loading State or Verses Grid */}
        {isLoadingChapter ? (
          <div className="flex flex-col items-center justify-center p-12 text-amber-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
            <span className="text-xs font-semibold text-slate-300">
              Loading all verses in {selectedBook} Chapter {selectedChapter}...
            </span>
          </div>
        ) : (
          <div className="space-y-2">
          {chapterVerses.map(({ verse, text }) => {
            const isLive =
              state.isOnAir &&
              state.activeVerse?.book === selectedBook &&
              state.activeVerse?.chapter === selectedChapter &&
              state.activeVerse?.verse === verse;

            const isStaged =
              state.stagedVerse?.book === selectedBook &&
              state.stagedVerse?.chapter === selectedChapter &&
              state.stagedVerse?.verse === verse;

            return (
              <div
                key={verse}
                className={`p-3 rounded-xl border transition-all flex items-start justify-between gap-3 group cursor-pointer ${
                  isLive
                    ? 'bg-emerald-950/40 border-emerald-500/60 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-500/30'
                    : isStaged
                    ? 'bg-amber-950/30 border-amber-500/50 ring-1 ring-amber-500/25'
                    : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-800/60 hover:border-slate-700'
                }`}
                onClick={() => handlePushVerseLive(verse, text)}
              >
                <div className="flex items-start gap-2.5 flex-1">
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                      isLive
                        ? 'bg-emerald-500 text-slate-950'
                        : isStaged
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-amber-400'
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
                  ) : isStaged ? (
                    <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                      🛡 STAGED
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
                      <span>{state.isAutoLive ? 'Push Live' : 'Stage Verse'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    </div>
  );
};