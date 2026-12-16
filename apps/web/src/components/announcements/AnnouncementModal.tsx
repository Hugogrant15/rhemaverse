import React, { useState } from 'react';
import { Megaphone, X, ChevronRight, Trash2 } from 'lucide-react';
import { AnnouncementItem } from '../../data/sampleAnnouncements';
import { VerseItem } from '../../data/sampleData';
import { StudioState } from '../../stores/studioStore';
import { LoveWorldRibbon } from '../LoveWorldRibbon';
import { announcementLiveText, countExtras } from '../../utils/announcementText';

interface AnnouncementModalProps {
  editingAnn: AnnouncementItem | null;
  state: StudioState;
  onSave: (draft: {
    title?: string;
    body?: string;
    badgeLabel?: string;
    style?: 'plate' | 'band';
    dateTime?: string;
    venue?: string;
    details: string[];
    ctaOrContact?: string;
  }) => Promise<void> | void;
  onDelete?: (id: string, e: React.MouseEvent) => void;
  onClose: () => void;
}

function initialTitle(item: AnnouncementItem | null): string {
  if (!item?.title) return '';
  const upper = item.title.trim().toUpperCase();
  return upper === 'CHURCH ANNOUNCEMENT' || upper === 'ANNOUNCEMENT' ? '' : item.title;
}

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({
  editingAnn,
  state,
  onSave,
  onDelete,
  onClose
}) => {
  const [formTitle, setFormTitle] = useState(() => initialTitle(editingAnn));
  const [formBody, setFormBody] = useState(() => editingAnn?.body || '');
  const badgeLabel = editingAnn?.badgeLabel || editingAnn?.category || 'CHURCH ANNOUNCEMENT';
  const [formStyle, setFormStyle] = useState<'plate' | 'band'>(() => (editingAnn?.style === 'band' ? 'band' : 'plate'));
  const [showExtras, setShowExtras] = useState(false);
  const [formDateTime, setFormDateTime] = useState(() => editingAnn?.dateTime || '');
  const [formVenue, setFormVenue] = useState(() => editingAnn?.venue || '');
  const [formDetails, setFormDetails] = useState(() => (editingAnn?.details ? editingAnn.details.join('\n') : ''));
  const [formCta, setFormCta] = useState(() => editingAnn?.ctaOrContact || '');

  const draftAnn: AnnouncementItem = {
    id: editingAnn?.id ?? 'draft',
    title: formTitle.trim() || undefined,
    body: formBody.trim() || undefined,
    badgeLabel: badgeLabel.trim() || undefined,
    style: formStyle === 'band' ? 'band' : undefined,
    dateTime: formDateTime.trim() || undefined,
    venue: formVenue.trim() || undefined,
    details: formDetails.split('\n').map((d) => d.trim()).filter(Boolean),
    ctaOrContact: formCta.trim() || undefined,
    active: true,
    order: 0
  };

  const previewVerse: VerseItem = {
    id: `preview-${draftAnn.id}`,
    book: 'ANNOUNCEMENTS',
    chapter: 1,
    verse: 1,
    translation: 'ANNOUNCEMENT',
    confidence: 100,
    text: announcementLiveText(draftAnn),
    isAnnouncement: true,
    announcement: draftAnn
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const details = formDetails
      .split('\n')
      .map((d) => d.trim())
      .filter(Boolean);

    const trimmedTitle = formTitle.trim();
    const title = trimmedTitle && trimmedTitle.toUpperCase() !== 'CHURCH ANNOUNCEMENT' ? trimmedTitle : undefined;

    await onSave({
      title,
      body: formBody.trim() || undefined,
      badgeLabel: badgeLabel.trim() || undefined,
      style: formStyle === 'band' ? 'band' : undefined,
      dateTime: formDateTime.trim() || undefined,
      venue: formVenue.trim() || undefined,
      details,
      ctaOrContact: formCta.trim() || undefined
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
            <Megaphone className="w-4 h-4" />
            <span>{editingAnn ? 'Edit Announcement' : 'New Church Announcement'}</span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {/* Emblem toggle on the 100% full-width announcement ribbon */}
          <div>
            <span className="text-slate-300 font-bold block mb-1">Ribbon layout (100% full width)</span>
            <div className="inline-flex rounded-lg overflow-hidden border border-slate-700" role="group" aria-label="Announcement style">
              {([['plate', 'With CC1 emblem'], ['band', 'Text only']] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFormStyle(value)}
                  aria-pressed={formStyle === value}
                  className={`px-3 py-1 font-bold cursor-pointer transition ${formStyle === value ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ann-headline" className="text-slate-300 font-bold block mb-1">Headline</label>
            <input
              id="ann-headline"
              type="text"
              placeholder="e.g. THE 3RD QUARTER FOUNDATION SCHOOL GRADUATION CEREMONY"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold focus:outline-none focus:border-amber-500 uppercase"
            />
          </div>

          <div>
            <label htmlFor="ann-sentence" className="text-slate-300 font-bold block mb-1">What to say</label>
            <textarea
              id="ann-sentence"
              rows={2}
              placeholder="e.g. comes up on Sunday the 11th of October in all our Group churches."
              value={formBody}
              onChange={(e) => setFormBody(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-medium focus:outline-none focus:border-amber-500"
            />
            <p className="text-[10px] text-slate-400 mt-1">Read straight after the headline. Leave it empty and it is made from the date and place below.</p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Strip preview</span>
            <div
              className="rounded-lg overflow-hidden border border-slate-800 bg-[#090a10] flex flex-col justify-end"
              style={{ aspectRatio: state.ribbonHeight === '35%' ? 16 / (9 * 0.35) : 16 / (9 * 0.3) }}
            >
              <LoveWorldRibbon verse={previewVerse} isCompact={true} template={state.activeTemplate} ribbonHeight={state.ribbonHeight} />
            </div>
          </div>

          <div className="rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => setShowExtras(!showExtras)}
              aria-expanded={showExtras}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 text-slate-300 font-bold hover:bg-slate-800/50 rounded-lg"
            >
              <span className="flex items-center gap-1.5">
                <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showExtras ? 'rotate-90' : ''}`} />
                Full-screen slide extras
              </span>
              <span className="text-[10px] font-medium text-slate-500">
                {countExtras(draftAnn) > 0 ? `${countExtras(draftAnn)} filled` : 'optional'}
              </span>
            </button>
            {showExtras && (
              <div className="px-3 pb-3 space-y-2.5">
                <p className="text-[10px] text-slate-400">Shown only when the screens are on Full. The strip keeps to the headline and sentence.</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="ann-date" className="text-slate-300 font-bold block mb-1">Date & time</label>
                    <input
                      id="ann-date"
                      type="text"
                      placeholder="e.g. Wednesday · 6:00 PM"
                      value={formDateTime}
                      onChange={(e) => setFormDateTime(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="ann-venue" className="text-slate-300 font-bold block mb-1">Place</label>
                    <input
                      id="ann-venue"
                      type="text"
                      placeholder="e.g. Main Auditorium"
                      value={formVenue}
                      onChange={(e) => setFormVenue(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="ann-points" className="text-slate-300 font-bold block mb-1">Points (one per line)</label>
                  <textarea
                    id="ann-points"
                    rows={3}
                    placeholder="Communion elements will be served&#10;Special prayer session with Pastor"
                    value={formDetails}
                    onChange={(e) => setFormDetails(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500 font-sans"
                  />
                </div>
                <div>
                  <label htmlFor="ann-footer" className="text-slate-300 font-bold block mb-1">Footer</label>
                  <input
                    id="ann-footer"
                    type="text"
                    placeholder="e.g. Invite your family and colleagues"
                    value={formCta}
                    onChange={(e) => setFormCta(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
            {editingAnn && onDelete ? (
              <button
                type="button"
                onClick={(e) => {
                  onClose();
                  onDelete(editingAnn.id, e);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/60 font-semibold text-xs transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            ) : <div />}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition shadow-lg"
              >
                {editingAnn ? 'Save Changes' : 'Add to Deck'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
