import React, { useState, useEffect } from 'react';
import { Play, Eye, BookOpen } from 'lucide-react';
import { BIBLE_METADATA, getBookChaptersCount, CanonicalBibleBook, normalizeBibleBook } from '../data/bibleMetadata';
import { fetchScripturePassage, getChapterVersesCount, verseFromResult } from '../services/bibleService';
import { StudioState } from '../stores/studioStore';
import { TRANSLATION_GROUPS } from '../data/translations';

// Grouped by language for the dropdown: English first, then Yorùbá / Igbo / Hausa

interface ManualScriptureDropdownBarProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  onShowToast?: (msg: string) => void;
  isCompact?: boolean;
}

export const ManualScriptureDropdownBar: React.FC<ManualScriptureDropdownBarProps> = ({
  state,
  updateState,
  onShowToast,
  isCompact = false
}) => {
  const selectedBook: CanonicalBibleBook = state.bibleNavigation?.book || 'Genesis';
  const selectedChapter = state.bibleNavigation?.chapter || 1;
  const selectedVerse = state.bibleNavigation?.verse || 1;
  const selectedTranslation = state.bibleNavigation?.translation || state.selectedTranslation || 'KJV';

  const [maxVerses, setMaxVerses] = useState<number>(6);
  const [isLoading, setIsLoading] = useState(false);

  // Dynamically calculate accurate verse count for chosen book & chapter
  useEffect(() => {
    let isCancelled = false;
    getChapterVersesCount(selectedBook, selectedChapter).then(cnt => {
      if (!isCancelled && cnt > 0) {
        setMaxVerses(cnt);
        if (selectedVerse > cnt) {
          updateState((prev) => ({
            ...prev,
            bibleNavigation: {
              ...prev.bibleNavigation,
              verse: 1
            }
          }));
        }
      }
    });
    return () => { isCancelled = true; };
  }, [selectedBook, selectedChapter]);

  const maxChapters = getBookChaptersCount(selectedBook) || 1;
  const chapterOptions = Array.from({ length: maxChapters }, (_, i) => i + 1);
  const verseOptions = Array.from({ length: maxVerses }, (_, i) => i + 1);

  const handleBookChange = (newBookRaw: string) => {
    const normBook = normalizeBibleBook(newBookRaw) || 'Genesis';
    const newMaxCh = getBookChaptersCount(normBook) || 1;
    const newCh = selectedChapter > newMaxCh ? 1 : selectedChapter;
    updateState((prev) => ({
      ...prev,
      bibleNavigation: {
        ...prev.bibleNavigation,
        book: normBook,
        chapter: newCh,
        verse: 1
      }
    }));
  };

  const handleChapterChange = (newCh: number) => {
    updateState((prev) => ({
      ...prev,
      bibleNavigation: {
        ...prev.bibleNavigation,
        chapter: newCh,
        verse: 1
      }
    }));
  };

  const handleVerseChange = (newV: number) => {
    updateState((prev) => ({
      ...prev,
      bibleNavigation: {
        ...prev.bibleNavigation,
        verse: newV
      }
    }));
  };

  const handleTranslationChange = (newTr: string) => {
    updateState((prev) => ({
      ...prev,
      selectedTranslation: newTr,
      bibleNavigation: {
        ...prev.bibleNavigation,
        translation: newTr
      }
    }));
  };

  const executeSelection = async (goLive: boolean) => {
    setIsLoading(true);
    try {
      const result = await fetchScripturePassage(
        selectedBook,
        selectedChapter,
        selectedVerse,
        selectedTranslation
      );

      if (result.source === 'not_found' || !result.text) {
        onShowToast?.(`⚠️ ${result.error || `Verse ${selectedVerse} not found in ${selectedBook} Chapter ${selectedChapter}`}`);
        return;
      }

      const verifiedVerse = { ...verseFromResult(result), confidence: 100 };

      if (goLive) {
        // Manual selection is a conscious action: Push directly live to auditorium projector
        updateState((prev) => ({
          ...prev,
          activeVerse: verifiedVerse,
          stagedVerse: null,
          selectedTranslation,
          bibleNavigation: {
            ...prev.bibleNavigation,
            book: selectedBook,
            chapter: selectedChapter,
            verse: selectedVerse,
            translation: selectedTranslation
          },
          isOnAir: true,
          isTextCleared: false,
          isBlackout: false,
          detectedAlert: null
        }));
        onShowToast?.(`⚡ LIVE: ${selectedBook} ${selectedChapter}:${selectedVerse} (${result.translation})`);
      } else {
        // Preview button: Stages it safely into Preview Deck without projecting
        updateState((prev) => ({
          ...prev,
          stagedVerse: verifiedVerse,
          selectedTranslation,
          bibleNavigation: {
            ...prev.bibleNavigation,
            book: selectedBook,
            chapter: selectedChapter,
            verse: selectedVerse,
            translation: selectedTranslation
          }
        }));
        onShowToast?.(`👁 PREVIEW: ${selectedBook} ${selectedChapter}:${selectedVerse} in Preview Deck`);
      }
    } catch (err) {
      console.error(err);
      onShowToast?.('Failed to load scripture passage');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`flex items-center gap-1.5 bg-slate-100 dark:bg-[#090b11] border border-slate-200 dark:border-slate-800 rounded-lg p-1.5 shadow-sm dark:shadow-md flex-wrap ${
        isCompact ? 'text-[11px]' : 'text-xs'
      }`}
    >
      <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold px-1 shrink-0">
        <BookOpen className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Manual:</span>
      </div>

      {/* 1. Book Dropdown */}
      <select
        value={selectedBook}
        onChange={(e) => handleBookChange(e.target.value)}
        className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded px-2 py-1 text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:border-amber-500 shrink-0 cursor-pointer"
      >
        <optgroup label="── Old Testament (39) ──" className="bg-slate-100 dark:bg-slate-950 text-amber-700 dark:text-amber-300 font-bold">
          {BIBLE_METADATA.filter(b => b.testament === 'OT').map(b => (
            <option key={b.name} value={b.name} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
              {b.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="── New Testament (27) ──" className="bg-slate-100 dark:bg-slate-950 text-amber-700 dark:text-amber-300 font-bold">
          {BIBLE_METADATA.filter(b => b.testament === 'NT').map(b => (
            <option key={b.name} value={b.name} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
              {b.name}
            </option>
          ))}
        </optgroup>
      </select>

      {/* 2. Chapter Dropdown */}
      <div className="flex items-center gap-0.5 shrink-0">
        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">Ch.</span>
        <select
          value={selectedChapter}
          onChange={(e) => handleChapterChange(Number(e.target.value))}
          className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded px-1.5 py-1 text-slate-900 dark:text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500 cursor-pointer"
        >
          {chapterOptions.map(ch => (
            <option key={ch} value={ch}>
              {ch}
            </option>
          ))}
        </select>
      </div>

      {/* 3. Verse Dropdown */}
      <div className="flex items-center gap-0.5 shrink-0">
        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">V.</span>
        <select
          value={selectedVerse}
          onChange={(e) => handleVerseChange(Number(e.target.value))}
          className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded px-1.5 py-1 text-slate-900 dark:text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500 cursor-pointer"
        >
          {verseOptions.map(v => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {/* 4. Translation Dropdown */}
      <select
        value={selectedTranslation}
        onChange={(e) => handleTranslationChange(e.target.value)}
        className="bg-white dark:bg-slate-900 border border-amber-500/50 dark:border-amber-500/40 rounded px-2 py-1 text-amber-700 dark:text-amber-300 font-bold focus:outline-none focus:border-amber-400 shrink-0 cursor-pointer"
      >
        {TRANSLATION_GROUPS.map((group) => (
          <optgroup key={group.language} label={group.language}>
            {group.translations.map((t) => (
              <option key={t.code} value={t.code} title={t.name}>
                {t.code}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      {/* 5. Action Buttons: Preview & Push Live */}
      <div className="flex items-center gap-1 ml-auto shrink-0">
        <button
          onClick={() => executeSelection(false)}
          disabled={isLoading}
          className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium transition cursor-pointer"
          title="Preview this scripture without projecting"
        >
          <Eye className="w-3 h-3 text-slate-500 dark:text-slate-400" />
          <span className="hidden md:inline">Preview</span>
        </button>

        <button
          onClick={() => executeSelection(true)}
          disabled={isLoading}
          className="flex items-center gap-1 px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition shadow-md cursor-pointer"
          title="Push this scripture live to the auditorium projector"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Push Live</span>
        </button>
      </div>
    </div>
  );
};