import { ManualScriptureDropdownBar } from './ManualScriptureDropdownBar';
import { parseScriptureFromText } from '../utils/clientScriptureNlp';
import { fetchScripturePassage, verseFromResult } from '../services/bibleService';
import { OPEN_BIBLE_TOPICS } from '../data/openBibleTopical';

import React, { useState } from 'react';
import { Search, Sparkles, Eye, Play, Tag, X, Trash2, BookOpen, ScrollText } from 'lucide-react';
import { VerseItem } from '../data/sampleData';
import { StudioState } from '../stores/studioStore';

export interface TranscriptSegment {
  id: string;
  timestamp: string;
  text: string;
}

interface EnginePaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  onShowToast?: (msg: string) => void;
  /** Verses heard (or looked up) this service, newest first — kept by the dashboard across panel switches */
  heardVerses: VerseItem[];
  onAddVerse: (verse: VerseItem) => void;
  liveSegments: TranscriptSegment[];
  onClearTranscript: () => void;
}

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

const sameVerse = (a: VerseItem | null | undefined, b: VerseItem) =>
  Boolean(a && a.book === b.book && a.chapter === b.chapter && a.verse === b.verse && a.translation === b.translation);

/** The sermon workspace: live caption, the verses heard this service, and the manual / topic lookups. */
export const EnginePane: React.FC<EnginePaneProps> = ({
  state,
  updateState,
  onShowToast,
  heardVerses,
  onAddVerse,
  liveSegments,
  onClearTranscript
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showManualBackup, setShowManualBackup] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showTopicExplorer, setShowTopicExplorer] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Supervised: into Preview. Auto-live: straight on screen.
  const handleGoLive = (verse: VerseItem) => {
    if (!state.isAutoLive) {
      updateState({ stagedVerse: verse, detectedAlert: null });
    } else {
      updateState({ activeVerse: verse, stagedVerse: null, isOnAir: true, isTextCleared: false, isBlackout: false, detectedAlert: null });
      onShowToast?.(`⚡ LIVE: ${verse.book} ${verse.chapter}:${verse.verse}`);
    }
  };

  // Always into Preview, even in Auto-live (check it before it goes on screen)
  const handlePreview = (verse: VerseItem) => updateState({ stagedVerse: verse, detectedAlert: null });

  const lookUp = async (book: string, chapter: number, verse: number, translation: string, confidence = 100) => {
    const res = await fetchScripturePassage(book, chapter, verse, translation);
    if (res.source === 'not_found' || !res.text) {
      onShowToast?.(`⚠️ ${res.error || `${book} ${chapter}:${verse} not found`}`);
      return null;
    }
    const found: VerseItem = { ...verseFromResult(res), confidence };
    onAddVerse(found);
    return found;
  };

  const handleLoadTopicVerse = async (book: string, chapter: number, verse: number) => {
    const found = await lookUp(book, chapter, verse, state.selectedTranslation, 99);
    if (found) handleGoLive(found);
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = searchQuery.trim() ? parseScriptureFromText(searchQuery) : null;
    if (!parsed) return;
    const found = await lookUp(parsed.book, parsed.chapter, parsed.startVerse, parsed.translation || state.selectedTranslation, parsed.isThematic ? 96 : 100);
    if (!found) return;
    setSearchQuery('');
    handleGoLive(found);
    if (state.isAutoLive && parsed.isThematic) {
      updateState({
        detectedTopic: {
          topic: parsed.themeTitle || 'Sermon Theme',
          primaryVerse: `${found.book} ${found.chapter}:${found.verse} (${found.translation})`,
          relatedVerses: parsed.relatedPassages || []
        }
      });
    }
  };

  const actionLabel = state.isAutoLive ? 'Go Live' : 'Preview';
  const ActionIcon = state.isAutoLive ? Play : Eye;
  const [top, ...rest] = heardVerses;

  const statusOf = (v: VerseItem) =>
    sameVerse(state.activeVerse, v) && state.isOnAir ? 'On screen' : sameVerse(state.stagedVerse, v) ? 'In preview' : null;

  return (
    <div className="flex-1 flex flex-col bg-[#fffdf9] dark:bg-[#0f1117] border-r border-stone-200/90 dark:border-slate-800/80 overflow-hidden min-w-0">
      {/* Header */}
      <div className="h-11 px-4 border-b border-stone-200/90 dark:border-slate-800 flex items-center justify-between gap-2 select-none shrink-0 bg-[#fbfaf7] dark:bg-transparent">
        <h1 className="text-sm font-semibold text-[#141926] dark:text-slate-100">Sermon</h1>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            className={`flex items-center gap-1.5 text-xs font-semibold transition px-2.5 py-1 rounded-md cursor-pointer ${
              showHistory ? 'bg-[#141926] text-white dark:bg-slate-200 dark:text-slate-900' : 'text-[#525866] dark:text-slate-300 hover:bg-amber-500/10 dark:hover:bg-slate-800'
            }`}
            title="Everything heard so far (the words being spoken show above Preview)"
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span>Transcript{liveSegments.length ? ` (${liveSegments.length})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowTopicExplorer(!showTopicExplorer);
              setShowManualBackup(false);
            }}
            className={`flex items-center gap-1.5 text-xs font-semibold transition px-2.5 py-1 rounded-md cursor-pointer ${
              showTopicExplorer ? 'bg-[#141926] text-white dark:bg-slate-200 dark:text-slate-900' : 'text-[#525866] dark:text-slate-300 hover:bg-amber-500/10 dark:hover:bg-slate-800'
            }`}
            title="Browse sermon topics and their key verses"
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Topics</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowManualBackup(!showManualBackup);
              setShowTopicExplorer(false);
            }}
            className={`flex items-center gap-1.5 text-xs font-semibold transition px-2.5 py-1 rounded-md cursor-pointer ${
              showManualBackup ? 'bg-[#141926] text-white dark:bg-slate-200 dark:text-slate-900' : 'text-[#525866] dark:text-slate-300 hover:bg-amber-500/10 dark:hover:bg-slate-800'
            }`}
            title="Open manual scripture selector (backup override only)"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Manual lookup</span>
          </button>
        </div>
      </div>

      {/* Transcript (on demand) */}
      {showHistory && (
        <div className="px-4 py-3 border-b border-stone-200/90 dark:border-slate-800/80 bg-[#f6f3eb] dark:bg-[#0d0f14] shrink-0">
          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {liveSegments.length === 0 ? (
              <p className="text-xs text-slate-500 py-1">Nothing heard yet. Press Start Mic; the words being spoken show above Preview.</p>
            ) : (
              liveSegments.map((seg) => (
                <div key={seg.id} className="flex items-start gap-3 text-xs">
                  <span className="text-[11px] font-mono text-slate-400 pt-px shrink-0">{seg.timestamp.slice(0, 5)}</span>
                  <p className="flex-1 text-slate-700 dark:text-slate-300 leading-relaxed">{seg.text}</p>
                </div>
              ))
            )}
          </div>
          {liveSegments.length > 0 && (
            <button type="button" onClick={onClearTranscript} className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-500 pt-2 cursor-pointer">
              <Trash2 className="w-3 h-3" />
              Clear transcript
            </button>
          )}
        </div>
      )}

      {/* Topics */}
      {showTopicExplorer && (
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-thin">
            {TOPIC_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {OPEN_BIBLE_TOPICS.filter((t) => selectedCategory === 'All' || t.category === selectedCategory).map((t) => (
              <div key={t.id} className="py-1.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block truncate">{t.topic}</span>
                  <span className="text-[11px] text-slate-500 block truncate">{t.summary}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLoadTopicVerse(t.primaryVerse.book, t.primaryVerse.chapter, t.primaryVerse.verse)}
                  className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold shrink-0 transition cursor-pointer"
                  title={`${actionLabel}: ${t.primaryVerse.label}`}
                >
                  {t.primaryVerse.label}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual lookup */}
      {showManualBackup && (
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type a reference and press Enter (e.g. Josh 24:15, Rom 8:28 NKJV)"
              className="w-full bg-[#f5f2ea] dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-md pl-8 pr-2 py-1.5 text-xs text-[#141926] dark:text-slate-200 placeholder-stone-400 dark:placeholder-slate-400 focus:outline-none focus:border-amber-500/60"
            />
          </form>
          <ManualScriptureDropdownBar state={state} updateState={updateState} onShowToast={onShowToast} isCompact={true} />
        </div>
      )}

      {/* Heard this service */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {state.detectedTopic && (
          <div className="p-3 rounded-lg bg-[#f6f3eb] dark:bg-slate-900/70 border border-amber-600/20 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#141926] dark:text-slate-100">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-500" />
                Topic: {state.detectedTopic.topic}
              </span>
              <button type="button" onClick={() => updateState({ detectedTopic: null })} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 cursor-pointer" title="Dismiss">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {(state.detectedTopic.relatedVerses?.length ?? 0) > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-slate-500">Related:</span>
                {state.detectedTopic.relatedVerses.map((relLabel) => (
                  <button
                    key={relLabel}
                    type="button"
                    onClick={async () => {
                      const parsed = parseScriptureFromText(relLabel);
                      if (parsed) await handleLoadTopicVerse(parsed.book, parsed.chapter, parsed.startVerse);
                    }}
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition cursor-pointer"
                  >
                    {relLabel}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Heard this service</h2>

        {!top ? (
          <div className="py-10 flex flex-col items-center text-center gap-2 text-slate-500">
            <BookOpen className="w-7 h-7 opacity-50" />
            <p className="text-sm">No verses yet.</p>
            <p className="text-xs max-w-xs leading-relaxed">
              Start the mic: every verse the preacher mentions appears here, newest first. Or use Manual lookup.
            </p>
          </div>
        ) : (
          <>
            {/* Newest: large, one action */}
            <div className="p-4 rounded-xl bg-[#f7f4ec] dark:bg-slate-900/80 border border-amber-600/25 dark:border-slate-700/70 shadow-sm dark:shadow-none">
              <div className="flex items-baseline justify-between gap-2 mb-2">
                <span className="text-base font-bold text-[#141926] dark:text-slate-50">
                  {top.book} {top.chapter}:{top.verse} <span className="text-xs font-semibold text-amber-700 dark:text-slate-500 ml-1">{top.translation}</span>
                </span>
                <span className="text-[11px] text-slate-500 shrink-0">
                  {statusOf(top) ?? ((top.confidence ?? 100) < 90 ? `Possible match (${top.confidence}%)` : '')}
                </span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-4 mb-3">{top.text}</p>
              <div className="flex items-center justify-end gap-2">
              {state.isAutoLive && (
                <button
                  type="button"
                  onClick={() => handlePreview(top)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold transition cursor-pointer"
                  title="Put in Preview first, without showing it"
                >
                  <Eye className="w-4 h-4" />
                  <span>Preview</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleGoLive(top)}
                className="flex items-center justify-center gap-1.5 px-6 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition cursor-pointer"
                title={state.isAutoLive ? 'Put on the screens now' : 'Send to Preview, then Go Live (Space)'}
              >
                <ActionIcon className="w-4 h-4" />
                <span>{actionLabel}</span>
              </button>
              </div>
            </div>

            {/* Earlier: compact rows, click = same action */}
            {rest.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                {rest.map((v) => {
                  const status = statusOf(v);
                  return (
                    <div key={v.id} className="flex items-stretch group">
                    <button
                      type="button"
                      onClick={() => handleGoLive(v)}
                      className="flex-1 min-w-0 text-left px-3 py-2 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition cursor-pointer"
                      title={`${actionLabel}: ${v.book} ${v.chapter}:${v.verse}`}
                    >
                      <span className="w-28 shrink-0 text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {v.book} {v.chapter}:{v.verse}
                        <span className="text-[11px] font-normal text-slate-500 ml-1">{v.translation}</span>
                      </span>
                      <span className="flex-1 min-w-0 text-xs text-slate-500 dark:text-slate-400 truncate">{v.text}</span>
                      {status ? (
                        <span className="text-[11px] text-slate-500 shrink-0">{status}</span>
                      ) : (
                        <ActionIcon className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 shrink-0" />
                      )}
                    </button>
                    {state.isAutoLive && (
                      <button
                        type="button"
                        onClick={() => handlePreview(v)}
                        className="px-3 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition cursor-pointer"
                        title={`Preview ${v.book} ${v.chapter}:${v.verse} first, without showing it`}
                        aria-label={`Preview ${v.book} ${v.chapter}:${v.verse}`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
