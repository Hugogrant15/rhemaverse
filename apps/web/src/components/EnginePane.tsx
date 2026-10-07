import { ManualScriptureDropdownBar } from './ManualScriptureDropdownBar';
import { parseScriptureFromText } from '../utils/clientScriptureNlp';
import { fetchScripturePassage } from '../services/bibleService';
import { OPEN_BIBLE_TOPICS, findTopicalMatch, BibleTopic } from '../data/openBibleTopical';

import React, { useState } from 'react';
import { Search, Book, Sparkles, Eye, Play, ChevronDown, Check, Mic, ShieldAlert, ChevronUp, Layers, Tag, X } from 'lucide-react';
import { SAMPLE_VERSES, VerseItem } from '../data/sampleData';
import { StudioState } from '../stores/studioStore';

interface EnginePaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  onShowToast?: (msg: string) => void;
}

const TRANSLATIONS = ['AMP', 'ASV', 'KJV', 'MSG', 'NKJV', 'NLT', 'TK', 'TWI-AS', 'TWI-KR', 'YLT'];

const TRANSLATION_NAMES: Record<string, string> = {
  NIV: 'New International Version',
  KJV: 'King James Version',
  AMP: 'Amplified Bible',
  MSG: 'The Message',
  NLT: 'New Living Translation',
  NKJV: 'New King James Version',
  ASV: 'American Standard Version',
  ESV: 'English Standard Version',
  YLT: "Young's Literal Translation",
  TK: 'Twi Akuapem',
  'TWI-AS': 'Twi Asante',
  'TWI-KR': 'Twi Fante'
};

const TOPIC_CATEGORIES = [
  'All',
  'Finances',
  'Spiritual Warfare',
  'Healing & Health',
  'Holy Spirit',
  'Faith & Prayer',
  'Peace & Comfort',
  'Family & Love',
  'Salvation & Grace',
  'Wisdom & Destiny'
];

export const EnginePane: React.FC<EnginePaneProps> = ({ state, updateState, onShowToast }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [verses, setVerses] = useState<VerseItem[]>(SAMPLE_VERSES);
  const [showManualBackup, setShowManualBackup] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showTopicExplorer, setShowTopicExplorer] = useState(false);

  const handleSearch = (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setVerses(SAMPLE_VERSES);
      return;
    }
    const filtered = SAMPLE_VERSES.filter((v) =>
      `${v.book} ${v.chapter}:${v.verse} ${v.text}`.toLowerCase().includes(q.toLowerCase())
    );
    setVerses(filtered);
  };

  const handleLoadTopicVerse = async (book: string, chapter: number, verse: number) => {
    const tr = state.selectedTranslation;
    const res = await fetchScripturePassage(book, chapter, verse, tr);
    if (res.source === 'not_found' || !res.text) {
      onShowToast?.(`⚠️ ${res.error || `Passage ${book} ${chapter}:${verse} unavailable`}`);
      return;
    }
    const newVerse: VerseItem = {
      id: `${book}-${chapter}-${verse}-${tr}`.toLowerCase(),
      book,
      chapter,
      verse,
      translation: tr,
      confidence: 99,
      text: res.text
    };
    setVerses((prev) => [newVerse, ...prev.filter((v) => v.id !== newVerse.id)]);
    handleGoLive(newVerse);
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const parsed = parseScriptureFromText(searchQuery);
    if (parsed) {
      const tr = parsed.translation || state.selectedTranslation;
      const res = await fetchScripturePassage(parsed.book, parsed.chapter, parsed.startVerse, tr);
      if (res.source === 'not_found' || !res.text) {
        onShowToast?.(`⚠️ ${res.error || `Citation not found: ${parsed.book} ${parsed.chapter}:${parsed.startVerse}`}`);
        return;
      }
      const foundVerse: VerseItem = {
        id: `${parsed.book}-${parsed.chapter}-${parsed.startVerse}-${tr}`.toLowerCase(),
        book: parsed.book,
        chapter: parsed.chapter,
        verse: parsed.startVerse,
        translation: tr,
        confidence: parsed.isThematic ? 96 : 100,
        text: res.text
      };
      setVerses([foundVerse, ...SAMPLE_VERSES]);

      if (!state.isAutoLive) {
        // Supervised Mode: Stage safely into Preview Deck
        updateState({
          stagedVerse: foundVerse,
          detectedAlert: null
        });
        onShowToast?.(`🛡 STAGED: ${parsed.book} ${parsed.chapter}:${parsed.startVerse} (${tr}) · Click Accept or Press Space to Project`);
      } else {
        // Auto-live Mode: Goes immediately to active projection
        updateState({
          activeVerse: foundVerse,
          stagedVerse: null,
          isOnAir: true,
          isTextCleared: false,
          isBlackout: false,
          detectedAlert: null,
          detectedTopic: parsed.isThematic ? {
            topic: parsed.themeTitle || 'Sermon Theme',
            primaryVerse: `${parsed.book} ${parsed.chapter}:${parsed.startVerse} (${tr})`,
            relatedVerses: parsed.relatedPassages || []
          } : state.detectedTopic
        });
        onShowToast?.(`⚡ LIVE: ${parsed.book} ${parsed.chapter}:${parsed.startVerse} (${tr})`);
      }
    }
  };

  const handleGoLive = (verse: VerseItem) => {
    if (!state.isAutoLive) {
      // Supervised Mode: Stage safely into Preview Deck
      updateState({
        stagedVerse: verse,
        detectedAlert: null
      });
      onShowToast?.(`🛡 STAGED: ${verse.book} ${verse.chapter}:${verse.verse} · Click Accept or Press Space to Project`);
    } else {
      // Auto-live Mode: Project immediately
      updateState({
        activeVerse: verse,
        stagedVerse: null,
        isOnAir: true,
        isTextCleared: false,
        isBlackout: false,
        detectedAlert: null
      });
      onShowToast?.(`⚡ LIVE: ${verse.book} ${verse.chapter}:${verse.verse}`);
    }
  };

  const handlePreview = (verse: VerseItem) => {
    // Stage into Preview Deck without changing live auditorium output
    updateState({ stagedVerse: verse });
    onShowToast?.(`🛡 STAGED IN PREVIEW: ${verse.book} ${verse.chapter}:${verse.verse}`);
  };

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-[#0f1117] border-r border-slate-300 dark:border-slate-800/80 overflow-hidden">
      {/* Pane Header: Celebrates Voice Recognition Core as Primary */}
      <div className="h-10 px-3.5 border-b border-slate-300 dark:border-slate-800 flex items-center justify-between text-xs select-none bg-slate-50/80 dark:bg-transparent">
        <div className="flex items-center gap-2">
          <span className="font-serif italic text-slate-400 dark:text-slate-500 font-bold">02</span>
          <span className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wide text-[11px] flex items-center gap-1.5">
            Voice Suggestions
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-mono text-[9px] font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            PRIMARY AI
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-slate-500">
            {state.latencyMs}ms LATENCY
          </span>

          <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={state.isAutoLive}
              onChange={(e) => updateState({ isAutoLive: e.target.checked })}
              className="rounded bg-slate-200 dark:bg-slate-800 border-slate-400 dark:border-slate-700 text-amber-500 focus:ring-0 w-3.5 h-3.5"
            />
            <span className="font-medium">Auto-live</span>
          </label>
        </div>
      </div>

      {/* Voice Core Status Banner + Collapsible Manual Backup Section */}
      <div className="p-2.5 border-b border-slate-300 dark:border-slate-800/80 bg-slate-50 dark:bg-[#0d0f14]/50 space-y-2">
        {/* Real-time Voice Capture Hero Pill */}
        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2 truncate">
            <Mic className="w-3.5 h-3.5 text-emerald-500 animate-pulse shrink-0" />
            <span className="text-[11px] font-semibold truncate">
              {state.hearingText ? `Listening: "${state.hearingText}"` : 'AI Voice Engine Ready (Primary Capture)'}
            </span>
          </div>
          <span className="text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded shrink-0">
            LIVE NLP
          </span>
        </div>

        {/* Translation Selector Banner */}
        <div className="flex items-center justify-between pt-0.5">
          <div
            onClick={async () => {
              const curIdx = TRANSLATIONS.indexOf(state.selectedTranslation);
              const nextTr = TRANSLATIONS[(curIdx + 1) % TRANSLATIONS.length];
              updateState({ selectedTranslation: nextTr });
              if (state.activeVerse && !state.activeVerse.isSong && !state.activeVerse.isAnnouncement) {
                const res = await fetchScripturePassage(state.activeVerse.book, state.activeVerse.chapter, state.activeVerse.verse, nextTr);
                if (res.source !== 'not_found' && res.text) {
                  updateState({
                    activeVerse: {
                      ...state.activeVerse,
                      id: `${state.activeVerse.book}-${state.activeVerse.chapter}-${state.activeVerse.verse}-${nextTr}`.toLowerCase(),
                      translation: nextTr,
                      text: res.text
                    }
                  });
                } else {
                  onShowToast?.(`⚠️ Translation ${nextTr} unavailable for current scripture`);
                }
              }
            }}
            title="Click to cycle translation"
            className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-bold cursor-pointer hover:underline"
          >
            <span>★ {state.selectedTranslation} — {TRANSLATION_NAMES[state.selectedTranslation] || 'Bible Translation'}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* OpenBible Sermon Topics Trigger */}
            <button
              type="button"
              onClick={() => {
                setShowTopicExplorer(!showTopicExplorer);
                if (showManualBackup) setShowManualBackup(false);
              }}
              className={`flex items-center gap-1 text-[10px] font-semibold transition px-2 py-0.5 rounded border ${
                showTopicExplorer
                  ? 'bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/40'
                  : 'text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 bg-slate-200/80 dark:bg-slate-800 border-slate-300 dark:border-slate-700/60'
              }`}
              title="Browse OpenBible sermon topics & thematic references"
            >
              <Tag className="w-3 h-3 text-amber-500" />
              <span>Sermon Topics {showTopicExplorer ? '▲' : '▼'}</span>
            </button>

            {/* Collapsible Manual Backup Trigger Button */}
            <button
              type="button"
              onClick={() => {
                setShowManualBackup(!showManualBackup);
                if (showTopicExplorer) setShowTopicExplorer(false);
              }}
              className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 transition px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 border border-slate-300 dark:border-slate-700/60"
              title="Open manual scripture selector (backup override only)"
            >
              <ShieldAlert className="w-3 h-3 text-amber-500" />
              <span>Manual {showManualBackup ? '▲' : '▼'}</span>
            </button>
          </div>
        </div>

        {/* Compare With Tags */}
        <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 flex-wrap">
          <span className="text-[10px] mr-1">Compare:</span>
          {TRANSLATIONS.map((tr) => (
            <button
              key={tr}
              onClick={async () => {
                updateState({ selectedTranslation: tr });
                if (state.activeVerse && !state.activeVerse.isSong && !state.activeVerse.isAnnouncement) {
                  const res = await fetchScripturePassage(state.activeVerse.book, state.activeVerse.chapter, state.activeVerse.verse, tr);
                  if (res.source !== 'not_found' && res.text) {
                    updateState({
                      activeVerse: {
                        ...state.activeVerse,
                        id: `${state.activeVerse.book}-${state.activeVerse.chapter}-${state.activeVerse.verse}-${tr}`.toLowerCase(),
                        translation: tr,
                        text: res.text
                      }
                    });
                  } else {
                    onShowToast?.(`⚠️ Translation ${tr} unavailable for current scripture`);
                  }
                }
              }}
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition ${
                state.selectedTranslation === tr
                  ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/40'
                  : 'bg-slate-200 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {tr}
            </button>
          ))}
        </div>

        {/* Collapsible Topic Explorer Section */}
        {showTopicExplorer && (
          <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-900/90 border border-amber-500/30 space-y-2 mt-1.5 animate-fade-in shadow-inner">
            <div className="flex items-center justify-between text-[10px] text-amber-600 dark:text-amber-400 font-bold">
              <span className="flex items-center gap-1">
                <Tag className="w-3 h-3" />
                <span>OPENBIBLE TOPICAL LIBRARY (1-TAP SCRIPTURE)</span>
              </span>
              <button
                type="button"
                onClick={() => setShowTopicExplorer(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-thin">
              {TOPIC_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap transition ${
                    selectedCategory === cat
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Topics for this category */}
            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
              {OPEN_BIBLE_TOPICS.filter((t) => selectedCategory === 'All' || t.category === selectedCategory).map((t) => (
                <div
                  key={t.id}
                  className="p-1.5 rounded bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 block truncate">
                      {t.topic}
                    </span>
                    <span className="text-[9px] text-slate-500 block truncate">
                      {t.summary}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleLoadTopicVerse(t.primaryVerse.book, t.primaryVerse.chapter, t.primaryVerse.verse)}
                      className="px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500 text-amber-700 dark:text-amber-300 hover:text-slate-950 text-[10px] font-mono font-bold border border-amber-500/30 transition"
                      title={`Go live with ${t.primaryVerse.label}`}
                    >
                      {t.primaryVerse.label}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Collapsed by default: Manual Backup Section */}
        {showManualBackup && (
          <div className="p-2 rounded-lg bg-amber-500/5 border border-amber-500/30 space-y-1.5 mt-1.5 animate-fade-in">
            <div className="flex items-center justify-between text-[10px] text-amber-600 dark:text-amber-400 font-bold">
              <span>⚠ EMERGENCY MANUAL OVERRIDE (BACKUP ONLY)</span>
              <span className="text-[9px] font-mono text-slate-500">Voice is Primary</span>
            </div>

            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Manual search & Enter (e.g. Josh 24:15, Rom 8:28)..."
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-md pl-8 pr-7 py-1 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
              />
              <Book className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2" />
            </form>

            <ManualScriptureDropdownBar
              state={state}
              updateState={updateState}
              onShowToast={onShowToast}
              isCompact={true}
            />
          </div>
        )}
      </div>

      {/* Suggested Scripture Cards: Driven by Voice AI */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Active Detected Sermon Topic Banner Card */}
        {state.detectedTopic && (
          <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-transparent border border-amber-500/40 shadow-sm space-y-2 animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Topic: {state.detectedTopic.topic}
                </span>
                <span className="text-[9px] font-mono font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded">
                  AI TOPIC
                </span>
              </div>
              <button
                type="button"
                onClick={() => updateState({ detectedTopic: null })}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                title="Dismiss topic alert"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap pt-0.5">
              <span className="text-[10px] text-slate-500 font-semibold">Primary Passage:</span>
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 font-mono">
                {state.detectedTopic.primaryVerse}
              </span>
            </div>

            {state.detectedTopic.relatedVerses && state.detectedTopic.relatedVerses.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-200 dark:border-slate-800/60">
                <span className="text-[10px] text-slate-500 font-medium">Related:</span>
                {state.detectedTopic.relatedVerses.map((relLabel) => (
                  <button
                    key={relLabel}
                    type="button"
                    onClick={async () => {
                      const parsed = parseScriptureFromText(relLabel);
                      if (parsed) {
                        await handleLoadTopicVerse(parsed.book, parsed.chapter, parsed.startVerse);
                      }
                    }}
                    className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-amber-500 hover:text-slate-950 transition border border-slate-300 dark:border-slate-700/80"
                  >
                    {relLabel}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Voice-Detected Scripture Matches ({verses.length})</span>
          </div>
          <span className="text-[10px] text-slate-500">Auto-Refreshes With Speech</span>
        </div>

        {verses.map((verse, index) => {
          const isTop = index === 0;
          return (
            <div
              key={verse.id}
              className={`p-3.5 rounded-xl border transition-all duration-200 relative select-none ${
                isTop
                  ? 'bg-slate-50 dark:bg-slate-900/90 border-amber-500/40 dark:border-slate-700/80 shadow-md ring-1 ring-amber-500/20'
                  : 'bg-white dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/60 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Card Meta Badges */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="w-4 h-4 rounded bg-slate-200 dark:bg-slate-800 text-[10px] text-slate-700 dark:text-slate-400 font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                  {isTop && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-[9px] font-bold tracking-wider">
                      TOP MATCH
                    </span>
                  )}
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {verse.book} {verse.chapter}:{verse.verse}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono font-semibold">({verse.translation})</span>
                </div>

                <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                  {verse.confidence || 98}% match
                </span>
              </div>

              {/* Passage Snippet */}
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-normal mb-3 line-clamp-3">
                "{verse.text}"
              </p>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800/60">
                <button
                  onClick={() => handlePreview(verse)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition border border-slate-300 dark:border-transparent"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-500" />
                  <span>Preview</span>
                </button>

                <button
                  onClick={() => handleGoLive(verse)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow-sm"
                  title={state.isAutoLive ? "Project immediately to live auditorium" : "Stage safely into preview deck"}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{state.isAutoLive ? 'Go Live' : 'Stage Verse'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
