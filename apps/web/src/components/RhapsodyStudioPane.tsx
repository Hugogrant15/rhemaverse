import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Plus, Play, Edit3, Trash2, ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { useStudioState } from '../stores/studioStore';
import { SAMPLE_RHAPSODY_ARTICLES, RhapsodyArticle, RhapsodySlideItem, getRhapsodySlides } from '../data/sampleRhapsody';
import { confirmDestructiveAction, showSuccessToast, showWarningAlert } from '../utils/alerts';
import { findScriptureRefs, ScriptureRef } from '../utils/rhapsodyImport';
import { fetchScripturePassage, verseFromResult } from '../services/bibleService';
import { beginLiveChange } from '../services/liveChange';
import { normalizeBibleBook } from '../data/bibleMetadata';
import { RhapsodyEditor } from './RhapsodyEditor';

const STORAGE_KEY_ROR = 'rhemaverse_rhapsody_articles';

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** What a row in the run-through is called: Date & topic, Opening scripture, paragraph "2a", PRAYER… */
function slideLabel(slide: RhapsodySlideItem): string {
  if (slide.type === 'title') return 'Date & topic';
  if (slide.type === 'anchor') return 'Opening scripture';
  if (slide.type === 'body') return `¶ ${slide.subtitle ?? ''}`;
  if (slide.type === 'further_study') return 'Further study';
  if (slide.type === 'reading_plan') return 'Reading plan';
  return slide.title;
}

/**
 * Rhapsody of Realities, read with the congregation on the strip: today's devotional opens by itself and
 * runs in order — the title with the opening scripture, then the message reading by reading, the prayer
 * or confession, further study. Click a row (or Space / → / ←) to put it on the screens; the scripture
 * chips put any verse the message quotes up on its own, from the Bibles on this computer. Devotionals
 * are added by importing a PDF, a photo or pasted text (see RhapsodyEditor).
 */
export const RhapsodyStudioPane: React.FC = () => {
  const { state, updateState } = useStudioState();
  const [articles, setArticles] = useState<RhapsodyArticle[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ROR);
      return saved ? JSON.parse(saved) : SAMPLE_RHAPSODY_ARTICLES;
    } catch {
      return SAMPLE_RHAPSODY_ARTICLES;
    }
  });
  const sorted = useMemo(() => [...articles].sort((a, b) => b.date.localeCompare(a.date)), [articles]);
  const [selectedArticleId, setSelectedArticleId] = useState<string>(() => (articles.find((a) => a.date === todayIso()) ?? sorted[0])?.id ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const [position, setPosition] = useState(0);
  const [editor, setEditor] = useState<{ article: RhapsodyArticle | null } | null>(null);

  const saveArticles = (next: RhapsodyArticle[]) => {
    setArticles(next);
    try {
      localStorage.setItem(STORAGE_KEY_ROR, JSON.stringify(next));
    } catch (err) {
      console.error('Failed to save Rhapsody articles', err);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return sorted.filter((a) => a.topic.toLowerCase().includes(q) || a.displayDate.toLowerCase().includes(q) || a.themeVerse.reference.toLowerCase().includes(q));
  }, [sorted, searchQuery]);

  const article = articles.find((a) => a.id === selectedArticleId) ?? sorted[0];
  const slides = useMemo(() => (article ? getRhapsodySlides(article) : []), [article]);
  const refs = useMemo<ScriptureRef[]>(() => {
    if (!article) return [];
    const furtherText = (article.furtherStudy ?? []).map((f) => f.reference).join('; ');
    return findScriptureRefs([article.themeVerse.reference, ...article.paragraphs, article.confession, furtherText].join(' '));
  }, [article]);

  const liveSlideId = state.isOnAir && !state.isTextCleared && state.activeVerse?.isRhapsody ? state.activeVerse.rhapsodySlide?.id : undefined;

  // A new devotional starts at its title
  useEffect(() => setPosition(0), [selectedArticleId]);

  const takeLive = (slide: RhapsodySlideItem) => {
    beginLiveChange();
    updateState((prev) => ({
      ...prev,
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false,
      stagedVerse: null,
      activeVerse: {
        id: `rhapsody-${slide.id}`,
        book: 'Rhapsody',
        chapter: 1,
        verse: 1,
        translation: 'ROR',
        confidence: 100,
        text: slide.content,
        isRhapsody: true,
        rhapsodySlide: slide
      }
    }));
  };

  const goTo = (index: number) => {
    const slide = slides[index];
    if (!slide) return;
    setPosition(index);
    takeLive(slide);
  };

  const projectRef = async (ref: ScriptureRef) => {
    const isLatest = beginLiveChange();
    const res = await fetchScripturePassage(ref.book, ref.chapter, ref.verse, state.selectedTranslation);
    if (!isLatest()) return;
    if (res.source === 'not_found' || !res.text) {
      showWarningAlert('Verse not found', res.error ?? `${ref.label} couldn't be found in the Bibles on this computer.`);
      return;
    }
    updateState((prev) => ({
      ...prev,
      activeVerse: { ...verseFromResult(res), confidence: 100 },
      stagedVerse: null,
      bibleNavigation: { book: normalizeBibleBook(res.book) ?? prev.bibleNavigation.book, chapter: res.chapter, verse: res.verse, translation: res.translation },
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    }));
  };

  // Space = put the current row on the screens, → / ← = the next / previous reading. Caught before the
  // console's own keys (which step Bible verses), and not while the editor is open or someone is typing.
  const keys = useRef({ slides, position, goTo, editorOpen: false });
  keys.current = { slides, position, goTo, editorOpen: Boolean(editor) };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { slides: list, position: at, goTo: go, editorOpen } = keys.current;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const step = e.code === 'ArrowRight' || e.code === 'ArrowDown' ? 1 : e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : e.code === 'Space' ? 0 : null;
      if (step === null) return;
      // While the editor is open these keys belong to it: nothing changes on the screens
      if (editorOpen) {
        e.stopImmediatePropagation();
        return;
      }
      if (list.length === 0) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      go(Math.min(list.length - 1, Math.max(0, at + step)));
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const handleDelete = async (target: RhapsodyArticle) => {
    const confirmed = await confirmDestructiveAction({
      title: 'Delete this devotional?',
      text: `"${target.topic}" (${target.displayDate}) will be removed. This cannot be undone.`,
      confirmButtonText: 'Yes, Delete'
    });
    if (!confirmed) return;
    const remaining = articles.filter((a) => a.id !== target.id);
    saveArticles(remaining);
    if (state.activeVerse?.isRhapsody && state.activeVerse.rhapsodySlide?.articleId === target.id) {
      updateState({ isTextCleared: true });
    }
    if (selectedArticleId === target.id) setSelectedArticleId([...remaining].sort((a, b) => b.date.localeCompare(a.date))[0]?.id ?? '');
    showSuccessToast('Devotional deleted');
  };

  /** From the editor: one devotional saved, or several days imported from a PDF */
  const handleSaved = (saved: RhapsodyArticle[]) => {
    const ids = new Set(saved.map((a) => a.id));
    const next = [...articles.filter((a) => !ids.has(a.id)), ...saved];
    saveArticles(next);
    // Keep whatever is on air in step with an edit
    const live = state.activeVerse?.rhapsodySlide;
    const edited = live ? saved.find((a) => a.id === live.articleId) : undefined;
    if (edited && live) {
      const same = getRhapsodySlides(edited).find((s) => s.id === live.id);
      if (same) takeLive(same);
    }
    setSelectedArticleId((saved.find((a) => a.date === todayIso()) ?? saved[0]).id);
    setEditor(null);
    showSuccessToast(saved.length > 1 ? `${saved.length} devotionals added` : 'Devotional saved');
  };

  const today = todayIso();

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-[#f5f3ee] dark:bg-slate-900 text-[#141926] dark:text-slate-100 select-none min-w-0">
      {/* Devotionals, newest first */}
      <div className="w-full md:w-64 lg:w-72 border-r border-stone-200/90 dark:border-slate-800 bg-[#fbfaf7] dark:bg-slate-950 flex flex-col shrink-0 min-w-0 max-h-48 md:max-h-full">
        <div className="p-3 border-b border-stone-200/90 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-[#141926] dark:text-white truncate">Rhapsody of Realities</h2>
            <button
              onClick={() => setEditor({ article: null })}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow shrink-0 cursor-pointer"
              title="Add a devotional from a PDF, a photo, pasted text or by typing"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by title, date or scripture…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.map((a) => {
            const selected = a.id === article?.id;
            const live = Boolean(liveSlideId && state.activeVerse?.rhapsodySlide?.articleId === a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedArticleId(a.id)}
                className={`w-full p-2.5 rounded-lg text-left transition border cursor-pointer ${selected ? 'bg-amber-500/15 dark:bg-slate-800/90 border-amber-600/45 dark:border-amber-500/50' : 'border-transparent hover:bg-[#efece4] dark:hover:bg-slate-900'}`}
              >
                <span className="flex items-center justify-between gap-2 text-[10px] font-bold">
                  <span className="text-amber-700 dark:text-amber-400 truncate">{a.displayDate}</span>
                  {live ? (
                    <span className="text-rose-600 dark:text-rose-400 font-black">● LIVE</span>
                  ) : a.date === today ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-black">TODAY</span>
                  ) : null}
                </span>
                <span className="block text-xs font-black text-slate-900 dark:text-white uppercase tracking-wide line-clamp-2 mt-0.5">{a.topic}</span>
              </button>
            );
          })}
          {filtered.length === 0 && <p className="text-center text-xs text-slate-500 py-8">No devotionals found</p>}
        </div>
      </div>

      {/* The selected devotional as a run-through */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {article ? (
          <>
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">{article.displayDate}</p>
                <h1 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wide">{article.topic}</h1>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button onClick={() => goTo(position)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer" title="Put the current reading on the screens (Space)">
                  <Play className="w-3 h-3 fill-current" />
                  <span>Show (Space)</span>
                </button>
                <button onClick={() => goTo(position - 1)} disabled={position === 0} className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer" title="Previous reading (←)" aria-label="Previous reading">
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => goTo(position + 1)} disabled={position >= slides.length - 1} className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer" title="Next reading (→)" aria-label="Next reading">
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <span className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-1" />
                <button onClick={() => setEditor({ article })} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-700 dark:text-amber-400 font-bold text-xs border border-slate-300 dark:border-slate-700 cursor-pointer" title="Edit this devotional">
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button onClick={() => void handleDelete(article)} className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50 cursor-pointer" title="Delete this devotional" aria-label="Delete this devotional">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <ol className="flex-1 overflow-y-auto p-3 space-y-1.5" aria-label="Run-through">
              {slides.map((slide, index) => {
                const live = slide.id === liveSlideId;
                const current = index === position;
                return (
                  <li key={slide.id}>
                    <button
                      type="button"
                      onClick={() => goTo(index)}
                      className={`w-full flex items-start gap-3 p-2.5 rounded-lg border text-left transition cursor-pointer ${
                        live
                          ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-400 dark:border-rose-500/70'
                          : current
                            ? 'bg-amber-50 dark:bg-slate-800/80 border-amber-500/60 dark:border-amber-500/50'
                            : 'bg-white dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <span className={`w-28 shrink-0 text-[11px] font-black uppercase tracking-wide ${slide.type === 'confession' ? 'text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'}`}>
                        {slideLabel(slide)}
                        {live && <span className="block text-rose-600 dark:text-rose-400">● ON AIR</span>}
                      </span>
                      <span className="flex-1 min-w-0 text-sm text-slate-900 dark:text-slate-100 font-semibold leading-snug line-clamp-3">
                        {slide.type === 'anchor' ? (
                          <>
                            <span className="text-amber-700 dark:text-amber-300 font-black">{slide.reference} </span>“{slide.content}”
                          </>
                        ) : (
                          slide.content
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {refs.length > 0 && (
              <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Scriptures in this message — tap to show the verse ({state.selectedTranslation})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {refs.map((ref) => (
                    <button key={ref.label} type="button" onClick={() => void projectRef(ref)} className="flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-transparent cursor-pointer">
                      <BookOpen className="w-3 h-3" />
                      {ref.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400 text-sm">
            <p>No devotionals yet.</p>
            <button onClick={() => setEditor({ article: null })} className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer">
              Add today’s Rhapsody
            </button>
          </div>
        )}
      </div>

      {editor && <RhapsodyEditor article={editor.article} existing={articles} onSave={handleSaved} onClose={() => setEditor(null)} />}
    </div>
  );
};
