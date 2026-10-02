import React, { useState } from 'react';
import { Play, Eye, BookOpen } from 'lucide-react';
import { BIBLE_METADATA, getBookChaptersCount } from '../data/bibleMetadata';
import { fetchScripturePassage } from '../services/bibleService';
import { StudioState } from '../stores/studioStore';

interface ManualScriptureDropdownBarProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  onShowToast?: (msg: string) => void;
  isCompact?: boolean;
}

const TRANSLATIONS = ['KJV', 'NIV', 'AMP', 'NLT', 'MSG', 'NKJV', 'ESV'];

export const ManualScriptureDropdownBar: React.FC<ManualScriptureDropdownBarProps> = ({
  state,
  updateState,
  onShowToast,
  isCompact = false
}) => {
  const [selectedBook, setSelectedBook] = useState<string>(state.activeVerse?.book || 'Joshua');
  const [selectedChapter, setSelectedChapter] = useState<number>(state.activeVerse?.chapter || 24);
  const [selectedVerse, setSelectedVerse] = useState<number>(state.activeVerse?.verse || 15);
  const [selectedTranslation, setSelectedTranslation] = useState<string>(state.selectedTranslation || 'NIV');
  const [isLoading, setIsLoading] = useState(false);

  const maxChapters = getBookChaptersCount(selectedBook);
  const chapterOptions = Array.from({ length: maxChapters }, (_, i) => i + 1);

  // Common maximum verses per chapter (can enter up to 80, or custom)
  const verseOptions = Array.from({ length: 60 }, (_, i) => i + 1);

  const handleBookChange = (newBook: string) => {
    setSelectedBook(newBook);
    const newMaxCh = getBookChaptersCount(newBook);
    if (selectedChapter > newMaxCh) {
      setSelectedChapter(1);
    }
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

      if (result.source === 'not_found') {
        onShowToast?.(`⚠️ ${result.text}`);
        return;
      }

      const verifiedVerse = {
        id: `${selectedBook}-${selectedChapter}-${selectedVerse}-${selectedTranslation}`.toLowerCase(),
        book: selectedBook,
        chapter: selectedChapter,
        verse: selectedVerse,
        translation: selectedTranslation,
        confidence: 100,
        text: result.text
      };

      if (goLive) {
        updateState({
          activeVerse: verifiedVerse,
          selectedTranslation,
          isOnAir: true,
          isTextCleared: false,
          isBlackout: false,
          detectedAlert: { verse: `${selectedBook} ${selectedChapter}:${selectedVerse}`, confidence: 100 }
        });
        onShowToast?.(`⚡ LIVE: ${selectedBook} ${selectedChapter}:${selectedVerse} (${selectedTranslation})`);
      } else {
        updateState({
          activeVerse: verifiedVerse,
          selectedTranslation
        });
        onShowToast?.(`👁 Previewing ${selectedBook} ${selectedChapter}:${selectedVerse}`);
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
      className={`flex items-center gap-1.5 bg-[#090b11] border border-slate-800 rounded-lg p-1.5 shadow-md flex-wrap ${
        isCompact ? 'text-[11px]' : 'text-xs'
      }`}
    >
      <div className="flex items-center gap-1 text-amber-400 font-bold px-1 shrink-0">
        <BookOpen className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Manual:</span>
      </div>

      {/* 1. Book Dropdown */}
      <select
        value={selectedBook}
        onChange={(e) => handleBookChange(e.target.value)}
        className="bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-slate-100 font-semibold focus:outline-none focus:border-amber-500 shrink-0 cursor-pointer"
      >
        <optgroup label="── Old Testament (39) ──" className="bg-slate-950 text-amber-300 font-bold">
          {BIBLE_METADATA.filter(b => b.testament === 'OT').map(b => (
            <option key={b.name} value={b.name} className="bg-slate-900 text-slate-100">
              {b.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="── New Testament (27) ──" className="bg-slate-950 text-amber-300 font-bold">
          {BIBLE_METADATA.filter(b => b.testament === 'NT').map(b => (
            <option key={b.name} value={b.name} className="bg-slate-900 text-slate-100">
              {b.name}
            </option>
          ))}
        </optgroup>
      </select>

      {/* 2. Chapter Dropdown */}
      <div className="flex items-center gap-0.5 shrink-0">
        <span className="text-[10px] text-slate-400 font-mono">Ch.</span>
        <select
          value={selectedChapter}
          onChange={(e) => setSelectedChapter(Number(e.target.value))}
          className="bg-slate-900 border border-slate-700/80 rounded px-1.5 py-1 text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500 cursor-pointer"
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
        <span className="text-[10px] text-slate-400 font-mono">V.</span>
        <select
          value={selectedVerse}
          onChange={(e) => setSelectedVerse(Number(e.target.value))}
          className="bg-slate-900 border border-slate-700/80 rounded px-1.5 py-1 text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500 cursor-pointer"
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
        onChange={(e) => setSelectedTranslation(e.target.value)}
        className="bg-slate-900 border border-amber-500/40 rounded px-2 py-1 text-amber-300 font-bold focus:outline-none focus:border-amber-400 shrink-0 cursor-pointer"
      >
        {TRANSLATIONS.map(tr => (
          <option key={tr} value={tr}>
            {tr}
          </option>
        ))}
      </select>

      {/* 5. Action Buttons: Preview & Push Live */}
      <div className="flex items-center gap-1 ml-auto shrink-0">
        <button
          onClick={() => executeSelection(false)}
          disabled={isLoading}
          className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
          title="Preview this scripture without projecting"
        >
          <Eye className="w-3 h-3 text-slate-400" />
          <span className="hidden md:inline">Preview</span>
        </button>

        <button
          onClick={() => executeSelection(true)}
          disabled={isLoading}
          className="flex items-center gap-1 px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition shadow-md"
          title="Push this scripture live to the auditorium projector"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Push Live</span>
        </button>
      </div>
    </div>
  );
};