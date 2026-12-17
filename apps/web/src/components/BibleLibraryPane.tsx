import React, { useState, useEffect } from 'react';
import { Search, Play, Eye, BookOpen, Loader2, X } from 'lucide-react';
import { CanonicalBibleBook, normalizeBibleBook } from '../data/bibleMetadata';
import { fetchScripturePassage, fetchChapterVerses, verseFromResult, searchOfflineBible, preloadBibleSearchIndex } from '../services/bibleService';
import { BibleSearchHit } from '../utils/bibleTextSearch';
import { getTranslation, supportedTranslationOr } from '../data/translations';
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
  // The translation the shown chapter ACTUALLY came from (KJV when the requested one couldn't be loaded)
  const [chapterTranslation, setChapterTranslation] = useState(activeTranslation);
  const chapterCredit = getTranslation(chapterTranslation)?.credit;
  const [isLoadingChapter, setIsLoadingChapter] = useState(false);
  const [searchHits, setSearchHits] = useState<BibleSearchHit[]>([]);
  const [searchedTr, setSearchedTr] = useState<string>('KJV');
  const [isSearchingText, setIsSearchingText] = useState(false);

  // Warm the offline search index for instant phrase lookup (< 3ms)
  useEffect(() => {
    preloadBibleSearchIndex(activeTranslation);
  }, [activeTranslation]);

  // Live offline phrase/keyword search whenever input isn't a direct reference
  useEffect(() => {
    const q = fastSearchQuery.trim();
    if (q.length < 3 || parseScriptureFromText(q)) {
      setSearchHits([]);
      setIsSearchingText(false);
      return;
    }
    let cancelled = false;
    setIsSearchingText(true);
    const timer = setTimeout(() => {
      void searchOfflineBible(q, activeTranslation, 25).then(({ hits, searchedTranslation }) => {
        if (cancelled) return;
        setSearchHits(hits);
        setSearchedTr(searchedTranslation);
        setIsSearchingText(false);
      });
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fastSearchQuery, activeTranslation]);

  // Automatically sync book and chapter when studio active or voice-detected scripture changes
  useEffect(() => {
    // Follow the STAGED verse when there is one — it's what the operator is about to approve. (Preferring
    // the live verse made Preview jump the selector back, so "Push Live" re-projected the old verse.)
    const target = state.stagedVerse || state.activeVerse;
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
      setChapterVerses(loaded.verses);
      setChapterTranslation(loaded.translation);
    } catch (err) {
      console.error('Failed to load chapter verses:', err);
    } finally {
      setIsLoadingChapter(false);
    }
  };

  useEffect(() => {
    loadChapterVerses(selectedBook, selectedChapter, activeTranslation);
  }, [selectedBook, selectedChapter, activeTranslation]);

  const pushSearchHit = async (hit: BibleSearchHit, mode: 'live' | 'preview') => {
    const normBook = normalizeBibleBook(hit.book) || 'Genesis';
    const res = await fetchScripturePassage(normBook, hit.chapter, hit.verse, activeTranslation);
    const text = res.text || hit.text;
    const tr = res.text ? res.translation : searchedTr;
    const verified = {
      id: `${normBook}-${hit.chapter}-${hit.verse}-${tr}`.toLowerCase(),
      book: normBook,
      chapter: hit.chapter,
      verse: hit.verse,
      translation: tr,
      confidence: 100,
      text
    };
    updateState((prev) => ({
      ...prev,
      ...(mode === 'live'
        ? { activeVerse: verified, stagedVerse: null, isOnAir: true, isTextCleared: false, isBlackout: false, detectedAlert: null }
        : { stagedVerse: verified }),
      bibleNavigation: {
        book: normBook,
        chapter: hit.chapter,
        verse: hit.verse,
        translation: supportedTranslationOr(tr)
      }
    }));
    onShowToast?.(`${mode === 'live' ? '⚡ LIVE' : '👁 PREVIEW'}: ${normBook} ${hit.chapter}:${hit.verse} (${tr})`);
  };

  // Fast Command Bar Execution (reference e.g. "rom 8:28" OR phrase e.g. "spirit of fear")
  const handleFastSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = fastSearchQuery.trim();
    if (!q) return;

    const parsed = parseScriptureFromText(q);
    if (parsed) {
      const normBook = normalizeBibleBook(parsed.book) || 'Genesis';
      const tr = parsed.translation || activeTranslation;

      const res = await fetchScripturePassage(normBook, parsed.chapter, parsed.startVerse, tr);
      if (res.source === 'not_found' || !res.text) {
        onShowToast?.(`⚠️ ${res.error || `Citation not found: ${normBook} ${parsed.chapter}:${parsed.startVerse}`}`);
        return;
      }

      const verified = { ...verseFromResult(res), confidence: 100 };

      // Manual selection is a conscious action: pushes immediately live to screen
      updateState((prev) => ({
        ...prev,
        activeVerse: verified,
        stagedVerse: null,
        selectedTranslation: supportedTranslationOr(tr, prev.selectedTranslation),
        bibleNavigation: {
          book: normBook,
          chapter: parsed.chapter,
          verse: parsed.startVerse,
          translation: supportedTranslationOr(tr)
        },
        isOnAir: true,
        isTextCleared: false,
        isBlackout: false,
        detectedAlert: null
      }));
      onShowToast?.(`⚡ LIVE: ${normBook} ${parsed.chapter}:${parsed.startVerse} (${res.translation})`);
      setFastSearchQuery('');
      return;
    }

    // Phrase search fallback: push top match live if found
    const { hits } = searchHits.length > 0 ? { hits: searchHits } : await searchOfflineBible(q, activeTranslation, 25);
    if (hits.length > 0) {
      setSearchHits(hits);
      await pushSearchHit(hits[0], 'live');
    } else {
      onShowToast?.(`No verses matched "${q}". Try a reference ("Romans 8:28") or phrase ("spirit of fear").`);
    }
  };

  const handlePushVerseLive = async (verseNum: number, text: string) => {
    if (!text) {
      onShowToast?.(`⚠️ Verse text is empty or unavailable.`);
      return;
    }

    const verified = {
      id: `${selectedBook}-${selectedChapter}-${verseNum}-${chapterTranslation}`.toLowerCase(),
      book: selectedBook,
      chapter: selectedChapter,
      verse: verseNum,
      translation: chapterTranslation,
      confidence: 100,
      text
    };

    // Manual selection: push directly live to auditorium projector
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
    onShowToast?.(`⚡ LIVE: ${selectedBook} ${selectedChapter}:${verseNum} (${chapterTranslation})`);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#f5f3ee] dark:bg-[#0c0e14] text-[#141926] dark:text-slate-100 select-none">
      {/* 1. Top Header & Fast Command Bar */}
      <div className="p-3 border-b border-stone-200/90 dark:border-slate-800/80 bg-[#fbfaf7] dark:bg-[#0f1118] space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/15 dark:bg-amber-500/20 border border-amber-600/30 dark:border-amber-500/40 text-amber-700 dark:text-amber-400 flex items-center justify-center font-bold">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-[#141926] dark:text-slate-100 uppercase tracking-wider">Manual Scripture Library</h2>
              <p className="text-[10px] text-[#525866] dark:text-slate-400">Direct Bible lookup without microphone voice capture</p>
            </div>
          </div>

          <span className="text-[10px] font-mono text-stone-500 dark:text-slate-500">66 Books · Genesis to Revelation</span>
        </div>

        {/* Fast Command Input Bar */}
        <form onSubmit={handleFastSearchSubmit} className="relative">
          <Search className="w-4 h-4 text-amber-700 dark:text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Type reference ('2 cori 5 11', 'Rom 8:28') OR any phrase ('spirit of fear', 'by his stripes')..."
            value={fastSearchQuery}
            onChange={(e) => setFastSearchQuery(e.target.value)}
            className="w-full bg-white dark:bg-slate-900/90 border border-stone-300/90 dark:border-slate-700/80 rounded-lg pl-9 pr-28 py-2 text-xs text-[#141926] dark:text-slate-100 font-semibold placeholder-stone-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30"
          />
          {fastSearchQuery && (
            <button
              type="button"
              onClick={() => setFastSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-24 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition shadow cursor-pointer"
          >
            Push Live (↵)
          </button>
        </form>

        {/* 2. Space-Saving Compact Dropdowns Bar */}
        <ManualScriptureDropdownBar
          state={state}
          updateState={updateState}
          onShowToast={onShowToast}
        />
      </div>

      {/* 3. Offline Phrase Search Results OR Chapter Verses Reader */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-[#0a0c10]">
        {fastSearchQuery.trim().length >= 3 && !parseScriptureFromText(fastSearchQuery.trim()) && (
          <div className="rounded-xl border border-amber-400/50 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/15 p-3 space-y-2.5">
            <div className="flex items-center justify-between border-b border-amber-300/50 dark:border-amber-500/20 pb-2">
              <div className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                  {isSearchingText
                    ? 'Searching offline Bible…'
                    : `${searchHits.length} phrase ${searchHits.length === 1 ? 'match' : 'matches'} for “${fastSearchQuery.trim()}”`}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 font-mono font-bold">
                  {searchedTr} OFFLINE
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFastSearchQuery('')}
                className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Clear
              </button>
            </div>
            {searchHits.length === 0 && !isSearchingText ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">No verses matched that phrase in {searchedTr}.</p>
            ) : (
              <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
                {searchHits.map((hit) => (
                  <div
                    key={`${hit.book}-${hit.chapter}-${hit.verse}`}
                    onClick={() => void pushSearchHit(hit, 'live')}
                    className="group p-2.5 rounded-lg bg-white dark:bg-slate-900/80 hover:bg-amber-50/60 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-amber-500/50 cursor-pointer transition flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <span className="text-xs font-black text-amber-700 dark:text-amber-400">
                        {hit.book} {hit.chapter}:{hit.verse}
                      </span>
                      <p className="text-xs text-slate-800 dark:text-slate-200 leading-snug">{hit.text}</p>
                    </div>
                    <div className="shrink-0 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => void pushSearchHit(hit, 'preview')}
                        className="p-1.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        title="Send to Preview"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void pushSearchHit(hit, 'live')}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] cursor-pointer"
                        title="Push Live immediately"
                      >
                        <Play className="w-3 h-3 fill-current" /> Live
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-amber-700 dark:text-amber-300">
              {selectedBook} Chapter {selectedChapter}
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 font-mono font-bold">
              {chapterTranslation}
            </span>
            {chapterTranslation !== activeTranslation && (
              <span className="text-[10px] text-amber-700 dark:text-amber-300/80" title="The selected translation couldn't be loaded for this chapter">
                ({activeTranslation} unavailable)
              </span>
            )}
            {chapterVerses.length > 0 && (
              <span className="text-xs px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-mono font-semibold border border-slate-300 dark:border-slate-700/60">
                {chapterVerses.length} {chapterVerses.length === 1 ? 'Verse' : 'Verses'}
              </span>
            )}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Click any verse below to Project Live
          </span>
        </div>
        {chapterCredit && <p className="text-[10px] text-slate-500 -mt-1">{chapterCredit}</p>}

        {/* Loading State or Verses Grid */}
        {isLoadingChapter ? (
          <div className="flex flex-col items-center justify-center p-12 text-amber-600 dark:text-amber-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-amber-600 dark:text-amber-400" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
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

            return (
              <div
                key={verse}
                className={`p-3 rounded-xl border transition-all flex items-start justify-between gap-3 group cursor-pointer ${
                  isLive
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/60 shadow-sm dark:shadow-lg dark:shadow-emerald-950/40 ring-1 ring-emerald-500/30'
                    : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800/80 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
                onClick={() => handlePushVerseLive(verse, text)}
              >
                <div className="flex items-start gap-2.5 flex-1">
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                      isLive
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {verse}
                  </span>
                  <p className="text-xs md:text-sm text-slate-900 dark:text-slate-100 font-medium leading-relaxed">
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
                      className="opacity-0 group-hover:opacity-100 flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition shadow cursor-pointer"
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
        )}
      </div>
    </div>
  );
};