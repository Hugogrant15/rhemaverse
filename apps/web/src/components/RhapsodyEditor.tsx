import React, { useMemo, useRef, useState } from 'react';
import { FileUp, ClipboardPaste, PenLine, X, AlertTriangle, Loader2 } from 'lucide-react';
import { RhapsodyArticle } from '../data/sampleRhapsody';
import { displayDateFor, ImportedDevotional, parseRhapsodyText, splitIntoReadings } from '../utils/rhapsodyImport';
import { isImportableFile, readTextFromFile } from '../services/documentText';

interface RhapsodyEditorProps {
  /** null = a new devotional (starts by asking where it comes from) */
  article: RhapsodyArticle | null;
  existing: RhapsodyArticle[];
  onSave: (articles: RhapsodyArticle[]) => void;
  onClose: () => void;
}

interface Form {
  date: string;
  topic: string;
  themeRef: string;
  themeText: string;
  message: string;
  confession: string;
  isPrayer: boolean;
  furtherStudy: string;
  oneYearPlan: string;
  twoYearPlan: string;
}

const EMPTY: Form = { date: '', topic: '', themeRef: '', themeText: '', message: '', confession: '', isPrayer: true, furtherStudy: '', oneYearPlan: '', twoYearPlan: '' };

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formFromArticle(a: RhapsodyArticle): Form {
  return {
    date: a.date,
    topic: a.topic,
    themeRef: a.themeVerse.reference,
    themeText: a.themeVerse.text,
    message: a.paragraphs.join('\n\n'),
    confession: a.confession,
    isPrayer: Boolean(a.isPrayer),
    furtherStudy: (a.furtherStudy ?? []).map((f) => f.reference).join('; '),
    oneYearPlan: a.oneYearPlan === 'Daily Bible Reading' ? '' : a.oneYearPlan,
    twoYearPlan: a.twoYearPlan === 'Daily Bible Reading' ? '' : a.twoYearPlan
  };
}

function formFromImport(d: ImportedDevotional): Form {
  return {
    date: d.date,
    topic: d.topic,
    themeRef: d.themeVerse.reference,
    themeText: d.themeVerse.text,
    message: d.paragraphs.join('\n\n'),
    confession: d.confession,
    isPrayer: d.isPrayer,
    furtherStudy: d.furtherStudy.join('; '),
    oneYearPlan: d.oneYearPlan,
    twoYearPlan: d.twoYearPlan
  };
}

function paragraphsOf(message: string): string[] {
  return message.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
}

/** The saved devotional; a new one for a date that already has one replaces it (same id) */
function articleFromForm(form: Form, base: RhapsodyArticle | null, existing: RhapsodyArticle[]): RhapsodyArticle {
  const id = base?.id ?? existing.find((a) => a.date === form.date)?.id ?? `ror-${form.date}-${Date.now().toString(36)}`;
  return {
    ...base,
    id,
    date: form.date,
    displayDate: displayDateFor(form.date),
    topic: form.topic.trim().toUpperCase(),
    author: base?.author ?? 'Pastor Chris Oyakhilome DSc. D.D.',
    themeVerse: { reference: form.themeRef.trim(), text: form.themeText.trim().replace(/^["“]|["”]$/g, '') },
    paragraphs: paragraphsOf(form.message),
    confession: form.confession.trim(),
    isPrayer: form.isPrayer,
    furtherStudy: form.furtherStudy
      .split(/;/)
      .map((r) => r.trim())
      .filter(Boolean)
      .map((reference) => ({ reference })),
    oneYearPlan: form.oneYearPlan.trim(),
    twoYearPlan: form.twoYearPlan.trim()
  };
}

const field = 'w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500';

/**
 * Adding or editing a Rhapsody devotional. A new one starts from a file (PDF or photo — e.g. a WhatsApp
 * status), pasted text, or typing; what was read is filled in for the operator to check, then saved.
 * A PDF holding several days lists them to import together.
 */
export const RhapsodyEditor: React.FC<RhapsodyEditorProps> = ({ article, existing, onSave, onClose }) => {
  const [step, setStep] = useState<'start' | 'reading' | 'days' | 'review'>(article ? 'review' : 'start');
  const [form, setForm] = useState<Form>(article ? formFromArticle(article) : { ...EMPTY, date: todayIso() });
  const [pasted, setPasted] = useState('');
  const [progress, setProgress] = useState<{ message: string; fraction?: number }>({ message: '' });
  const [problem, setProblem] = useState('');
  const [source, setSource] = useState<'photo' | 'pdf' | 'text' | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [days, setDays] = useState<ImportedDevotional[]>([]);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const existingDates = useMemo(() => new Set(existing.filter((a) => a.id !== article?.id).map((a) => a.date)), [existing, article]);

  const applyImportedText = (text: string, from: 'photo' | 'pdf' | 'text') => {
    const found = parseRhapsodyText(text);
    setSource(from);
    if (found.length > 1) {
      setDays(found);
      setPicked(new Set(found.map((d, i) => (existingDates.has(d.date) ? -1 : i)).filter((i) => i >= 0)));
      setStep('days');
      return;
    }
    setForm(formFromImport(found[0]));
    setMissing(found[0].missing);
    setStep('review');
  };

  const readFile = async (file: File) => {
    setProblem('');
    if (!isImportableFile(file)) {
      setProblem('That file can’t be read. Use a PDF, a photo (JPG / PNG) or a text file.');
      return;
    }
    setStep('reading');
    setProgress({ message: 'Opening…' });
    try {
      const text = await readTextFromFile(file, (message, fraction) => setProgress({ message, fraction }));
      if (!text.trim()) throw new Error('No words were found in this file.');
      applyImportedText(text, file.type.startsWith('image/') ? 'photo' : file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? 'pdf' : 'text');
    } catch (err) {
      setProblem(err instanceof Error ? err.message : 'The file couldn’t be read.');
      setStep('start');
    }
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.topic.trim() || !form.date) return;
    onSave([articleFromForm(form, article, existing)]);
  };

  const importDays = () => {
    const chosen = days.filter((_, i) => picked.has(i)).map((d) => articleFromForm(formFromImport(d), null, existing));
    if (chosen.length > 0) onSave(chosen);
  };

  const paragraphs = paragraphsOf(form.message);
  const readings = paragraphs.reduce((n, p) => n + splitIntoReadings(p).length, 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden" role="dialog" aria-label={article ? 'Edit devotional' : 'Add a devotional'}>
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <h2 className="text-sm font-black uppercase text-white">{article ? 'Edit devotional' : step === 'review' ? 'Check and save' : 'Add a Rhapsody devotional'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 'start' && (
          <div className="p-4 space-y-3 text-xs overflow-y-auto">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files[0];
                if (file) void readFile(file);
              }}
              onClick={() => fileInput.current?.click()}
              className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition ${dragOver ? 'border-amber-400 bg-amber-500/10' : 'border-slate-700 hover:border-slate-500'}`}
            >
              <FileUp className="w-7 h-7 mx-auto text-amber-400" />
              <p className="mt-2 text-sm font-bold text-slate-100">Drop a PDF or a photo here, or click to choose</p>
              <p className="mt-1 text-slate-400">A photo of the page, a screenshot (e.g. from a WhatsApp status) or the Rhapsody PDF. Read on this computer — no internet needed.</p>
              <input
                ref={fileInput}
                type="file"
                accept="application/pdf,image/*,text/plain"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void readFile(file);
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ror-paste" className="flex items-center gap-1.5 font-bold text-slate-300">
                <ClipboardPaste className="w-3.5 h-3.5" /> Or paste the text (from the Rhapsody app or website)
              </label>
              <textarea id="ror-paste" rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Paste the whole day: title, scripture, message, prayer…" className={field} />
              <div className="flex justify-between items-center gap-2">
                <button type="button" onClick={() => setStep('review')} className="flex items-center gap-1.5 text-slate-400 hover:text-slate-200">
                  <PenLine className="w-3.5 h-3.5" /> Type it in yourself
                </button>
                <button type="button" disabled={!pasted.trim()} onClick={() => applyImportedText(pasted, 'text')} className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold">
                  Fill in from the text
                </button>
              </div>
            </div>

            {problem && <p className="flex items-center gap-1.5 text-rose-300"><AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {problem}</p>}
          </div>
        )}

        {step === 'reading' && (
          <div className="p-10 text-center space-y-3" aria-live="polite">
            <Loader2 className="w-7 h-7 mx-auto text-amber-400 animate-spin" />
            <p className="text-sm text-slate-200 font-semibold">{progress.message}</p>
            {progress.fraction !== undefined && (
              <div className="h-1.5 max-w-xs mx-auto rounded bg-slate-800 overflow-hidden">
                <div className="h-full bg-amber-400 transition-all" style={{ width: `${Math.round(progress.fraction * 100)}%` }} />
              </div>
            )}
          </div>
        )}

        {step === 'days' && (
          <div className="p-4 space-y-3 text-xs overflow-y-auto">
            <p className="text-slate-300">
              Found <strong>{days.length} days</strong> in this {source === 'pdf' ? 'PDF' : 'text'}. Days you already have are not ticked.
            </p>
            <ul className="space-y-1 max-h-[55vh] overflow-y-auto">
              {days.map((d, i) => (
                <li key={i}>
                  <label className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-950/60 border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={picked.has(i)}
                      onChange={() =>
                        setPicked((p) => {
                          const next = new Set(p);
                          if (next.has(i)) next.delete(i);
                          else next.add(i);
                          return next;
                        })
                      }
                    />
                    <span className="w-44 shrink-0 text-amber-400 font-bold">{displayDateFor(d.date)}</span>
                    <span className="flex-1 truncate text-slate-100 font-bold">{d.topic || 'No title found'}</span>
                    {existingDates.has(d.date) && <span className="text-slate-500">already added</span>}
                    {d.missing.length > 0 && <span className="text-amber-300" title={`Not found: ${d.missing.join(', ')}`}>check</span>}
                  </label>
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button type="button" onClick={() => setStep('start')} className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold">
                Back
              </button>
              <button type="button" disabled={picked.size === 0} onClick={importDays} className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black">
                Add {picked.size} {picked.size === 1 ? 'day' : 'days'}
              </button>
            </div>
          </div>
        )}

        {step === 'review' && (
          <form onSubmit={save} className="p-4 overflow-y-auto space-y-3 text-xs">
            {source === 'photo' && (
              <p className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/40 text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Read from a photo: check the words before saving — a small or blurred photo can misread a few letters, especially the large first letter of the message.
              </p>
            )}
            {missing.length > 0 && (
              <p className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-800 text-slate-300">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                Not found in the {source === 'photo' ? 'photo' : source === 'pdf' ? 'PDF' : 'text'}: {missing.join(', ')}. Fill {missing.length === 1 ? 'it' : 'them'} in below.
              </p>
            )}

            <div className="grid grid-cols-[10rem_1fr] gap-2.5">
              <div>
                <label htmlFor="ror-date" className="text-slate-300 font-bold block mb-1">Date</label>
                <input id="ror-date" type="date" required value={form.date} onChange={(e) => set({ date: e.target.value })} className={field} />
              </div>
              <div>
                <label htmlFor="ror-title" className="text-slate-300 font-bold block mb-1">Title</label>
                <input id="ror-title" type="text" required value={form.topic} onChange={(e) => set({ topic: e.target.value })} placeholder="e.g. BORN INTO GOD" className={`${field} font-bold uppercase`} />
              </div>
            </div>
            {!article && existingDates.has(form.date) && <p className="text-amber-300">There is already a devotional for {displayDateFor(form.date)} — saving replaces it.</p>}

            <div className="grid grid-cols-[10rem_1fr] gap-2.5">
              <div>
                <label htmlFor="ror-ref" className="text-slate-300 font-bold block mb-1">Opening scripture</label>
                <input id="ror-ref" type="text" value={form.themeRef} onChange={(e) => set({ themeRef: e.target.value })} placeholder="1 Corinthians 12:13" className={field} />
              </div>
              <div>
                <label htmlFor="ror-verse" className="text-slate-300 font-bold block mb-1">Its words</label>
                <input id="ror-verse" type="text" value={form.themeText} onChange={(e) => set({ themeText: e.target.value })} placeholder="For by one Spirit are we all baptized into one body…" className={field} />
              </div>
            </div>

            <div>
              <label htmlFor="ror-message" className="flex justify-between text-slate-300 font-bold mb-1">
                <span>The message (a blank line between paragraphs)</span>
                <span className="font-medium text-slate-400">
                  {paragraphs.length} {paragraphs.length === 1 ? 'paragraph' : 'paragraphs'} · {readings} on the strip
                </span>
              </label>
              <textarea id="ror-message" rows={9} value={form.message} onChange={(e) => set({ message: e.target.value })} className={`${field} leading-relaxed`} />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="ror-prayer" className="text-amber-400 font-bold">{form.isPrayer ? 'Prayer' : 'Confession'}</label>
                <div className="flex rounded-md overflow-hidden border border-slate-700 text-[11px]">
                  {[true, false].map((prayer) => (
                    <button key={String(prayer)} type="button" onClick={() => set({ isPrayer: prayer })} className={`px-2 py-0.5 font-bold ${form.isPrayer === prayer ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
                      {prayer ? 'Prayer' : 'Confession'}
                    </button>
                  ))}
                </div>
              </div>
              <textarea id="ror-prayer" rows={3} value={form.confession} onChange={(e) => set({ confession: e.target.value })} className={`${field} leading-relaxed`} />
            </div>

            <div>
              <label htmlFor="ror-further" className="text-slate-300 font-bold block mb-1">Further study (separate with ;)</label>
              <input id="ror-further" type="text" value={form.furtherStudy} onChange={(e) => set({ furtherStudy: e.target.value })} placeholder="John 14:20; 2 Corinthians 5:17" className={field} />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="ror-plan1" className="text-slate-300 font-bold block mb-1">1-year reading plan</label>
                <input id="ror-plan1" type="text" value={form.oneYearPlan} onChange={(e) => set({ oneYearPlan: e.target.value })} placeholder="Hebrews 2 & Jeremiah 36-37" className={field} />
              </div>
              <div>
                <label htmlFor="ror-plan2" className="text-slate-300 font-bold block mb-1">2-year reading plan</label>
                <input id="ror-plan2" type="text" value={form.twoYearPlan} onChange={(e) => set({ twoYearPlan: e.target.value })} placeholder="1 Peter 1:13-25 & Ezekiel 33" className={field} />
              </div>
            </div>

            <div className="flex justify-between gap-2 pt-3 border-t border-slate-800">
              {!article ? (
                <button type="button" onClick={() => setStep('start')} className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold">
                  Back
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black">
                  Save
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
