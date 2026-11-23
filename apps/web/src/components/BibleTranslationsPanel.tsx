import React, { useState } from 'react';
import { Globe, BookOpen, Check, X, Loader2, Download } from 'lucide-react';
import { RETIRED_TRANSLATIONS, TRANSLATIONS, TranslationInfo } from '../data/translations';
import { normalizeBibleBook } from '../data/bibleMetadata';
import { clearSavedTranslation, saveChapterForOffline, savedTranslationStats } from '../services/bibleService';

const ONLINE = TRANSLATIONS.filter((t) => t.source === 'web');
// A service rarely needs more; it also keeps the AMP and NASB well inside their 1,000-verse limits
const MAX_PREPARE_CHAPTERS = 12;

type CellState = 'waiting' | 'saving' | 'saved' | 'failed';

/** "2 Corinthians 5, Romans 8-9; Psalm 23" → [{book, chapter}, …] (unknown books are reported back) */
function parsePassages(input: string): { chapters: Array<{ book: string; chapter: number }>; unknown: string[] } {
  const chapters: Array<{ book: string; chapter: number }> = [];
  const unknown: string[] = [];
  for (const raw of input.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean)) {
    const m = raw.match(/^(.+?)\s+(\d+)(?::\d+(?:\s*-\s*\d+)?)?(?:\s*[-–]\s*(\d+))?$/);
    const book = m ? normalizeBibleBook(m[1]) : null;
    if (!m || !book) {
      unknown.push(raw);
      continue;
    }
    const from = Number(m[2]);
    const to = m[3] ? Math.max(from, Number(m[3])) : from;
    for (let c = from; c <= to; c++) if (!chapters.some((x) => x.book === book && x.chapter === c)) chapters.push({ book, chapter: c });
  }
  return { chapters, unknown };
}

/** The NASB's publisher limit: verses saved on this computer, out of 1,000 */
const StorageMeter: React.FC<{ t: TranslationInfo; verses: number; onClear: () => void }> = ({ t, verses, onClear }) => {
  const cap = t.maxStoredVerses ?? 0;
  const ratio = Math.min(1, verses / cap);
  const tone = ratio >= 0.95 ? 'bg-rose-500' : ratio >= 0.8 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div className="px-3 pb-2 -mt-0.5 text-[11px] text-slate-500">
      <div className="flex items-center justify-between gap-2">
        <span>
          {t.code} on this computer: <b className="text-slate-700 dark:text-slate-300 tabular-nums">{verses.toLocaleString()}</b> of{' '}
          {cap.toLocaleString()} verses allowed
          {ratio >= 1 && ' — limit reached: new verses still show, but are no longer saved'}
        </span>
        <button type="button" onClick={onClear} disabled={!verses} className="shrink-0 underline hover:text-slate-700 dark:hover:text-slate-300 disabled:opacity-40 disabled:no-underline cursor-pointer disabled:cursor-default">
          Clear {t.code}
        </button>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden" role="meter" aria-label={`${t.code} verses saved`} aria-valuemin={0} aria-valuemax={cap} aria-valuenow={verses}>
        <div className={`h-full ${tone}`} style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
};

/** Where each translation comes from, what works offline, and saving a service's passages ahead of time. */
export const BibleTranslationsPanel: React.FC = () => {
  const credits = TRANSLATIONS.filter((t) => t.credit);
  // Bumped after saving or clearing, so the counts below are read again
  const [, setRevision] = useState(0);
  const refresh = () => setRevision((n) => n + 1);

  const [passages, setPassages] = useState('');
  const [problem, setProblem] = useState('');
  const [progress, setProgress] = useState<Array<{ label: string; cells: Record<string, CellState> }>>([]);
  const [isSaving, setIsSaving] = useState(false);

  const prepare = async () => {
    const { chapters, unknown } = parsePassages(passages);
    if (unknown.length) {
      setProblem(`Couldn't read: ${unknown.join(', ')} — write them like "Romans 8" or "Psalm 23".`);
      return;
    }
    if (!chapters.length) {
      setProblem('Type the chapters the pastor will use, e.g. "2 Corinthians 5, Romans 8".');
      return;
    }
    if (chapters.length > MAX_PREPARE_CHAPTERS) {
      setProblem(`That's ${chapters.length} chapters — prepare up to ${MAX_PREPARE_CHAPTERS} at a time.`);
      return;
    }
    if (!navigator.onLine) {
      setProblem('This needs internet — prepare before the service, while you are online.');
      return;
    }
    setProblem('');
    setIsSaving(true);
    const rows = chapters.map(({ book, chapter }) => ({
      label: `${book} ${chapter}`,
      cells: Object.fromEntries(ONLINE.map((t) => [t.code, 'waiting' as CellState]))
    }));
    setProgress(rows);
    const mark = (row: number, code: string, cell: CellState) =>
      setProgress((prev) => prev.map((r, i) => (i === row ? { ...r, cells: { ...r.cells, [code]: cell } } : r)));
    for (const [row, { book, chapter }] of chapters.entries()) {
      // One chapter at a time, its translations together
      await Promise.all(
        ONLINE.map(async (t) => {
          mark(row, t.code, 'saving');
          const ok = await saveChapterForOffline(book, chapter, t.code).catch(() => false);
          mark(row, t.code, ok ? 'saved' : 'failed');
        })
      );
    }
    setIsSaving(false);
    refresh();
  };

  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
        {TRANSLATIONS.map((t) => {
          const saved = t.source === 'web' ? savedTranslationStats(t.code) : null;
          return (
            <div key={t.code}>
              <div className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs">
                <div className="min-w-0">
                  <span className="font-mono font-black text-slate-900 dark:text-slate-100 mr-2">{t.code}</span>
                  <span className="text-slate-600 dark:text-slate-400 truncate">{t.name}</span>
                  {t.language !== 'English' && <span className="ml-1.5 text-[10px] text-slate-400">· {t.language}</span>}
                </div>
                <div className="shrink-0 flex items-center gap-1.5 text-[11px] font-semibold">
                  {t.source === 'bundled' ? (
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400" title="Part of RhemaVerse — instant, works with no internet">
                      <BookOpen className="w-3.5 h-3.5" /> Built in
                    </span>
                  ) : (
                    <span
                      className="flex items-center gap-1 text-slate-500"
                      title="Fetched from bolls.life; chapters already shown or prepared are saved here and work with no internet"
                    >
                      <Globe className="w-3.5 h-3.5" /> Online · {saved?.chapters ? `${saved.chapters} chapter${saved.chapters === 1 ? '' : 's'} saved for offline` : 'nothing saved for offline'}
                    </span>
                  )}
                </div>
              </div>
              {t.maxStoredVerses && saved && (
                <StorageMeter
                  t={t}
                  verses={saved.verses}
                  onClear={() => {
                    clearSavedTranslation(t.code);
                    refresh();
                  }}
                />
              )}
            </div>
          );
        })}
        {Object.entries(RETIRED_TRANSLATIONS).map(([code, reason]) => (
          <div key={code} className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs opacity-70">
            <span className="font-mono font-black text-slate-500 line-through">{code}</span>
            <span className="text-[11px] text-slate-500 text-right">{reason.split(' — ')[0]}</span>
          </div>
        ))}
      </div>
      <p className="text-[10px] leading-snug text-slate-500">
        Built-in Bibles work instantly with no internet. Online ones work offline only for chapters saved on this computer; anything else
        shows KJV (labelled KJV) when the internet is down.
      </p>

      {/* Prepare for service: save the sermon's chapters in every online translation while there is internet */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2">
        <div>
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Prepare for service</p>
          <p className="text-[11px] text-slate-500">
            Type the chapters the pastor will use. They are saved in {ONLINE.map((t) => t.code).join(', ')}, so switching translation is
            instant and works with no internet.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            id="prepare-passages"
            type="text"
            value={passages}
            onChange={(e) => setPassages(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !isSaving && void prepare()}
            placeholder="2 Corinthians 5, Romans 8-9, Psalm 23"
            className="flex-1 min-w-0 px-2 py-1.5 rounded-md text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 outline-none focus:border-slate-500"
          />
          <button
            type="button"
            onClick={() => void prepare()}
            disabled={isSaving}
            className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-50 cursor-pointer disabled:cursor-wait"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            {isSaving ? 'Saving…' : 'Save for offline'}
          </button>
        </div>
        {problem && <p className="text-[11px] text-rose-600 dark:text-rose-400">{problem}</p>}
        {progress.length > 0 && (
          <div className="overflow-x-auto">
            <table className="text-[11px] w-full">
              <thead>
                <tr className="text-slate-500">
                  <th className="text-left font-semibold pr-2 py-0.5">Chapter</th>
                  {ONLINE.map((t) => (
                    <th key={t.code} className="font-mono font-semibold px-1">
                      {t.code}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {progress.map((r) => (
                  <tr key={r.label}>
                    <td className="pr-2 py-0.5 text-slate-700 dark:text-slate-300 whitespace-nowrap">{r.label}</td>
                    {ONLINE.map((t) => (
                      <td key={t.code} className="px-1 text-center" aria-label={`${r.label} ${t.code}: ${r.cells[t.code]}`}>
                        {r.cells[t.code] === 'saved' ? (
                          <Check className="w-3.5 h-3.5 inline text-emerald-500" />
                        ) : r.cells[t.code] === 'failed' ? (
                          <X className="w-3.5 h-3.5 inline text-rose-500" />
                        ) : r.cells[t.code] === 'saving' ? (
                          <Loader2 className="w-3.5 h-3.5 inline animate-spin text-slate-400" />
                        ) : (
                          <span className="text-slate-400">·</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {!isSaving && progress.some((r) => Object.values(r.cells).includes('failed')) && (
              <p className="mt-1 text-[10px] text-slate-500">
                ✕ = not saved (the source didn't answer, or an AMP / NASB limit was reached: 1,000 verses, and never a complete book). Try again, or use a built-in translation for
                that chapter.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="text-[10px] leading-snug text-slate-500 space-y-0.5">
        {credits.map((t) => (
          <p key={t.code}>
            {t.credit}
            {t.creditUrl && (
              <>
                {' '}
                <a href={t.creditUrl} target="_blank" rel="noreferrer" className="underline hover:text-slate-700 dark:hover:text-slate-300">
                  {t.creditUrl.replace('https://', '')}
                </a>
              </>
            )}
          </p>
        ))}
        <p>BSB, WEB, ASV, YLT and KJV are in the public domain. Free translations via bible.helloao.org.</p>
      </div>
    </div>
  );
};
