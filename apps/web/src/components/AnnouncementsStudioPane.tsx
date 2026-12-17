import React, { useState, useEffect, useRef } from 'react';
import {
  Megaphone, Plus, Search, Play, ArrowRight, ArrowLeft, RotateCw,
  CreditCard, Trash2, Edit3, Flame, ClipboardPaste
} from 'lucide-react';
import { SAMPLE_ANNOUNCEMENTS, AnnouncementItem } from '../data/sampleAnnouncements';
import { SAMPLE_PRAYER_POINTS, PrayerPointItem } from '../data/samplePrayerPoints';
import { GivingAccount, VerseItem } from '../data/sampleData';
import { StudioState, DEFAULT_GIVING_ACCOUNTS } from '../stores/studioStore';
import { confirmDestructiveAction, confirmSaveAction, showSuccessToast } from '../utils/alerts';
import { announcementLiveText, ParsedBulkLine, realTitle, stripSentence } from '../utils/announcementText';
import { givingLines, givingLiveText, givingTitle, isEspees } from '../utils/givingText';
import { ScreenMonitor } from './ScreenMonitor';
import { AnnouncementsList } from './announcements/AnnouncementsList';
import { GivingAccountsList } from './announcements/GivingAccountsList';
import { PrayerPointsList } from './announcements/PrayerPointsList';
import { AnnouncementModal } from './announcements/AnnouncementModal';
import { GivingAccountModal } from './announcements/GivingAccountModal';
import { PrayerPointModal } from './announcements/PrayerPointModal';
import { BulkPasteModal } from './announcements/BulkPasteModal';

interface AnnouncementsStudioPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

const STORAGE_KEY_ANN = 'rhemaverse_custom_announcements';
const STORAGE_KEY_GIVING = 'rhemaverse_custom_giving_accounts';
const STORAGE_KEY_PRAYERS = 'rhemaverse_custom_prayer_points';
const ESPEES_ADDED_FLAG = 'rhemaverse_espees_placeholder_added';

const prayerVerse = (p: PrayerPointItem): VerseItem => ({
  id: `preview-prayer-${p.id}`,
  book: p.label || 'OPENING PRAYER',
  chapter: 1,
  verse: 1,
  translation: 'PRAYER',
  confidence: 100,
  text: p.text,
  isPrayerPoint: true,
  prayerPoint: p
});

const announcementVerse = (ann: AnnouncementItem): VerseItem => ({
  id: `preview-${ann.id}`,
  book: 'ANNOUNCEMENTS',
  chapter: 1,
  verse: 1,
  translation: 'ANNOUNCEMENT',
  confidence: 100,
  text: announcementLiveText(ann),
  isAnnouncement: true,
  announcement: ann
});

const givingVerse = (g: GivingAccount): VerseItem => ({
  id: `preview-giving-${g.id}`,
  book: 'CHURCH GIVING',
  chapter: 1,
  verse: 1,
  translation: 'GIVING',
  confidence: 100,
  text: givingLiveText(g),
  isGiving: true,
  givingAccount: g
});

export const AnnouncementsStudioPane: React.FC<AnnouncementsStudioPaneProps> = ({ state, updateState }) => {
  const [deckTab, setDeckTab] = useState<'announcements' | 'prayers' | 'giving'>('announcements');

  // --- Announcements State ---
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ANN);
      if (saved) {
        const parsed: AnnouncementItem[] = JSON.parse(saved);
        return parsed.map((a) => {
          let updated = { ...a };
          if (updated.title && updated.title.trim().toUpperCase() === 'CHURCH ANNOUNCEMENT') {
            updated.title = undefined;
          }
          if (a.id === 'ann-1' && a.dateTime?.includes('Wednesday · 6:00 PM')) {
            updated = { ...updated, dateTime: 'WEDNESDAY 26TH OCTOBER 2026, 6:00PM (GMT+1)' };
          }
          return updated;
        });
      }
    } catch (e) {
      console.error(e);
    }
    return SAMPLE_ANNOUNCEMENTS;
  });
  const [selectedAnnId, setSelectedAnnId] = useState<string>(SAMPLE_ANNOUNCEMENTS[0]?.id || '');
  const [annSearch, setAnnSearch] = useState('');

  // --- Giving Accounts State ---
  const [givingAccounts, setGivingAccounts] = useState<GivingAccount[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_GIVING);
      if (saved) {
        const list: GivingAccount[] = JSON.parse(saved);
        const placeholder = DEFAULT_GIVING_ACCOUNTS.find((g) => isEspees(g));
        if (placeholder && !localStorage.getItem(ESPEES_ADDED_FLAG) && !list.some((g) => isEspees(g))) {
          const withEspees = [...list, placeholder];
          localStorage.setItem(STORAGE_KEY_GIVING, JSON.stringify(withEspees));
          localStorage.setItem(ESPEES_ADDED_FLAG, '1');
          return withEspees;
        }
        return list;
      }
    } catch (e) {
      console.error(e);
    }
    return state.givingAccounts && state.givingAccounts.length > 0
      ? state.givingAccounts
      : DEFAULT_GIVING_ACCOUNTS;
  });
  const [selectedGivingId, setSelectedGivingId] = useState<string>(givingAccounts[0]?.id || '');
  const [givingSearch, setGivingSearch] = useState('');

  // --- Opening Prayer Points State ---
  const [prayers, setPrayers] = useState<PrayerPointItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PRAYERS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return SAMPLE_PRAYER_POINTS;
  });
  const [selectedPrayerId, setSelectedPrayerId] = useState<string>(() => SAMPLE_PRAYER_POINTS[0]?.id || '');
  const [prayerSearch, setPrayerSearch] = useState('');

  // Auto-carousel timer
  const [isAutoLooping, setIsAutoLooping] = useState(false);
  const [loopIntervalSec, setLoopIntervalSec] = useState<number>(8);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const loopTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Modals
  const [annModal, setAnnModal] = useState<{ open: boolean; item: AnnouncementItem | null }>({ open: false, item: null });
  const [givingModal, setGivingModal] = useState<{ open: boolean; item: GivingAccount | null }>({ open: false, item: null });
  const [prayerModal, setPrayerModal] = useState<{ open: boolean; item: PrayerPointItem | null }>({ open: false, item: null });
  const [bulkModal, setBulkModal] = useState<'announcements' | 'prayers' | null>(null);

  const selectedAnnouncement = announcements.find((a) => a.id === selectedAnnId) || announcements[0];
  const selectedGiving = givingAccounts.find((g) => g.id === selectedGivingId) || givingAccounts[0];
  const selectedPrayer = prayers.find((p) => p.id === selectedPrayerId) || prayers[0];

  const saveAnnouncements = (newItems: AnnouncementItem[]) => {
    setAnnouncements(newItems);
    try {
      localStorage.setItem(STORAGE_KEY_ANN, JSON.stringify(newItems));
    } catch (err) {
      console.error('Failed to save announcements', err);
    }
  };

  const saveGivingAccounts = (newAccounts: GivingAccount[]) => {
    setGivingAccounts(newAccounts);
    updateState({ givingAccounts: newAccounts });
    try {
      localStorage.setItem(STORAGE_KEY_GIVING, JSON.stringify(newAccounts));
    } catch (err) {
      console.error('Failed to save giving accounts', err);
    }
  };

  const savePrayers = (newItems: PrayerPointItem[]) => {
    setPrayers(newItems);
    try {
      localStorage.setItem(STORAGE_KEY_PRAYERS, JSON.stringify(newItems));
    } catch (err) {
      console.error('Failed to save prayer points', err);
    }
  };

  const handlePushPrayerLive = (p: PrayerPointItem) => {
    setSelectedPrayerId(p.id);
    updateState({
      activeVerse: { ...prayerVerse(p), id: `prayer-${p.id}` },
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
  };

  const handleNextPrayer = () => {
    const idx = prayers.findIndex((p) => p.id === selectedPrayerId);
    if (idx < prayers.length - 1) {
      const next = prayers[idx + 1];
      setSelectedPrayerId(next.id);
      if (state.isOnAir && state.activeVerse?.isPrayerPoint) handlePushPrayerLive(next);
    }
  };

  const handlePrevPrayer = () => {
    const idx = prayers.findIndex((p) => p.id === selectedPrayerId);
    if (idx > 0) {
      const prev = prayers[idx - 1];
      setSelectedPrayerId(prev.id);
      if (state.isOnAir && state.activeVerse?.isPrayerPoint) handlePushPrayerLive(prev);
    }
  };

  const handlePushAnnLive = (ann: AnnouncementItem) => {
    setSelectedAnnId(ann.id);
    updateState({
      activeVerse: { ...announcementVerse(ann), id: `announcement-${ann.id}` },
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
  };

  const handlePushGivingLive = (giving: GivingAccount) => {
    setSelectedGivingId(giving.id);
    updateState({
      activeVerse: { ...givingVerse(giving), id: `giving-${giving.id}` },
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
  };

  const handleNextAnn = () => {
    const currentIndex = announcements.findIndex((a) => a.id === selectedAnnId);
    if (currentIndex < announcements.length - 1) {
      const nextAnn = announcements[currentIndex + 1];
      setSelectedAnnId(nextAnn.id);
      if (state.isOnAir && state.activeVerse?.isAnnouncement) {
        handlePushAnnLive(nextAnn);
      }
    } else if (isAutoLooping && announcements.length > 0) {
      const firstAnn = announcements[0];
      setSelectedAnnId(firstAnn.id);
      handlePushAnnLive(firstAnn);
    }
  };

  const handlePrevAnn = () => {
    const currentIndex = announcements.findIndex((a) => a.id === selectedAnnId);
    if (currentIndex > 0) {
      const prevAnn = announcements[currentIndex - 1];
      setSelectedAnnId(prevAnn.id);
      if (state.isOnAir && state.activeVerse?.isAnnouncement) {
        handlePushAnnLive(prevAnn);
      }
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (deckTab === 'announcements' && selectedAnnouncement) {
          handlePushAnnLive(selectedAnnouncement);
        } else if (deckTab === 'prayers' && selectedPrayer) {
          handlePushPrayerLive(selectedPrayer);
        } else if (deckTab === 'giving' && selectedGiving) {
          handlePushGivingLive(selectedGiving);
        }
      } else if (deckTab === 'announcements') {
        if (e.code === 'ArrowRight' || e.code === 'ArrowDown') {
          e.preventDefault();
          handleNextAnn();
        } else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') {
          e.preventDefault();
          handlePrevAnn();
        }
      } else if (deckTab === 'prayers') {
        if (e.code === 'ArrowRight' || e.code === 'ArrowDown') {
          e.preventDefault();
          handleNextPrayer();
        } else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') {
          e.preventDefault();
          handlePrevPrayer();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deckTab, selectedAnnId, selectedPrayerId, selectedGivingId, announcements, prayers, givingAccounts, state.isOnAir]);

  // Auto-play loop for announcements
  useEffect(() => {
    if (!isAutoLooping || announcements.length <= 1 || deckTab !== 'announcements') {
      if (loopTimerRef.current) clearInterval(loopTimerRef.current);
      setProgressPercent(0);
      return;
    }

    const stepMs = 100;
    const totalSteps = (loopIntervalSec * 1000) / stepMs;
    let stepCount = 0;

    loopTimerRef.current = setInterval(() => {
      stepCount++;
      setProgressPercent(Math.min(100, (stepCount / totalSteps) * 100));

      if (stepCount >= totalSteps) {
        stepCount = 0;
        setProgressPercent(0);
        handleNextAnn();
      }
    }, stepMs);

    return () => {
      if (loopTimerRef.current) clearInterval(loopTimerRef.current);
    };
  }, [isAutoLooping, selectedAnnId, loopIntervalSec, announcements, deckTab]);

  const handleSaveAnn = async (draft: {
    title?: string;
    body?: string;
    badgeLabel?: string;
    style?: 'plate' | 'band';
    dateTime?: string;
    venue?: string;
    details: string[];
    ctaOrContact?: string;
  }) => {
    const editingAnn = annModal.item;
    const confirmName = draft.title || draft.body || 'Announcement';

    if (editingAnn) {
      const confirmed = await confirmSaveAction({
        title: 'Save Announcement Changes?',
        text: `Do you want to save the updates to "${confirmName}"? If currently live on air, it will immediately reflect on all broadcast screens.`,
        confirmButtonText: 'Yes, Save Changes',
        cancelButtonText: 'Cancel'
      });
      if (!confirmed) return;

      const updatedAnnItem: AnnouncementItem = {
        ...editingAnn,
        title: draft.title,
        body: draft.body,
        badgeLabel: draft.badgeLabel,
        style: draft.style,
        dateTime: draft.dateTime,
        venue: draft.venue,
        details: draft.details,
        ctaOrContact: draft.ctaOrContact
      };

      saveAnnouncements(announcements.map((a) => (a.id === editingAnn.id ? updatedAnnItem : a)));

      if (
        state.activeVerse?.isAnnouncement &&
        (state.activeVerse.announcement?.id === editingAnn.id || state.activeVerse.id === `announcement-${editingAnn.id}`)
      ) {
        updateState({
          activeVerse: {
            ...state.activeVerse,
            text: announcementLiveText(updatedAnnItem),
            announcement: updatedAnnItem
          }
        });
      }

      showSuccessToast('Announcement changes saved!');
    } else {
      const newAnn: AnnouncementItem = {
        id: `ann-${Date.now()}`,
        title: draft.title,
        body: draft.body,
        badgeLabel: draft.badgeLabel,
        style: draft.style,
        dateTime: draft.dateTime,
        venue: draft.venue,
        details: draft.details,
        ctaOrContact: draft.ctaOrContact,
        active: true,
        order: announcements.length + 1
      };
      saveAnnouncements([...announcements, newAnn]);
      setSelectedAnnId(newAnn.id);
      showSuccessToast('Announcement added to deck');
    }
    setAnnModal({ open: false, item: null });
  };

  const handleSavePrayer = async (draft: { label?: string; text: string; reference?: string }) => {
    const editingPrayer = prayerModal.item;
    if (editingPrayer) {
      const updatedItem: PrayerPointItem = { ...editingPrayer, ...draft };
      savePrayers(prayers.map((p) => (p.id === editingPrayer.id ? updatedItem : p)));
      if (state.activeVerse?.isPrayerPoint && state.activeVerse.prayerPoint?.id === editingPrayer.id) {
        updateState({
          activeVerse: { ...state.activeVerse, text: updatedItem.text, prayerPoint: updatedItem }
        });
      }
      showSuccessToast('Prayer point updated!');
    } else {
      const newPrayer: PrayerPointItem = { id: `pray-${Date.now()}`, ...draft };
      savePrayers([...prayers, newPrayer]);
      setSelectedPrayerId(newPrayer.id);
      showSuccessToast('Prayer point added');
    }
    setPrayerModal({ open: false, item: null });
  };

  const handleDeletePrayer = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = prayers.find((p) => p.id === id);
    const confirmed = await confirmDestructiveAction({
      title: 'Delete Prayer Point?',
      text: `Delete "${target?.text || 'this prayer point'}"?`,
      confirmButtonText: 'Yes, Delete'
    });
    if (confirmed) {
      const remaining = prayers.filter((p) => p.id !== id);
      savePrayers(remaining);
      if (selectedPrayerId === id && remaining.length > 0) setSelectedPrayerId(remaining[0].id);
      if (state.activeVerse?.isPrayerPoint && state.activeVerse.prayerPoint?.id === id) {
        if (remaining.length > 0) handlePushPrayerLive(remaining[0]);
        else updateState({ isTextCleared: true });
      }
      showSuccessToast('Prayer point deleted');
    }
  };

  const handleBulkImport = (items: ParsedBulkLine[]) => {
    const now = Date.now();
    if (bulkModal === 'announcements') {
      const added: AnnouncementItem[] = items.map((item, idx) => ({
        id: `ann-${now}-${idx}`,
        title: item.title,
        body: item.body,
        active: true,
        order: announcements.length + idx + 1
      }));
      saveAnnouncements([...announcements, ...added]);
      if (added[0]) setSelectedAnnId(added[0].id);
      showSuccessToast(`Added ${added.length} announcement${added.length === 1 ? '' : 's'} to deck`);
    } else if (bulkModal === 'prayers') {
      const added: PrayerPointItem[] = items.map((item, idx) => ({
        id: `pray-${now}-${idx}`,
        label: 'OPENING PRAYER',
        text: item.title ? item.title : item.body,
        reference: item.title ? item.body : undefined
      }));
      savePrayers([...prayers, ...added]);
      if (added[0]) setSelectedPrayerId(added[0].id);
      showSuccessToast(`Added ${added.length} prayer point${added.length === 1 ? '' : 's'}`);
    }
    setBulkModal(null);
  };

  const handleDeleteAnn = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const targetAnn = announcements.find((a) => a.id === id);
    const confirmed = await confirmDestructiveAction({
      title: 'Delete Announcement?',
      text: `Are you sure you want to delete "${targetAnn?.title || 'this announcement'}"? This action cannot be undone.`,
      confirmButtonText: 'Yes, Delete'
    });
    if (confirmed) {
      const remaining = announcements.filter((a) => a.id !== id);
      saveAnnouncements(remaining);
      if (selectedAnnId === id && remaining.length > 0) {
        setSelectedAnnId(remaining[0].id);
      }

      if (
        state.activeVerse?.isAnnouncement &&
        (state.activeVerse.announcement?.id === id || state.activeVerse.id === `announcement-${id}`)
      ) {
        if (remaining.length > 0) {
          handlePushAnnLive(remaining[0]);
        } else {
          updateState({ isTextCleared: true });
        }
      }

      showSuccessToast('Announcement deleted');
    }
  };

  const handleSaveGiving = async (draftGiving: GivingAccount) => {
    const editingGiving = givingModal.item;

    if (editingGiving) {
      const confirmed = await confirmSaveAction({
        title: 'Save Giving Account Changes?',
        text: 'Do you want to save the updates to this church giving account?',
        confirmButtonText: 'Yes, Save Changes',
        cancelButtonText: 'Cancel'
      });
      if (!confirmed) return;

      const updatedGivingItem: GivingAccount = { ...draftGiving, id: editingGiving.id };
      saveGivingAccounts(givingAccounts.map((g) => (g.id === editingGiving.id ? updatedGivingItem : g)));

      if (
        state.activeVerse?.isGiving &&
        (state.activeVerse.givingAccount?.id === editingGiving.id || state.activeVerse.id === `giving-${editingGiving.id}`)
      ) {
        updateState({
          activeVerse: {
            ...state.activeVerse,
            text: givingLiveText(updatedGivingItem),
            givingAccount: updatedGivingItem
          }
        });
      }

      showSuccessToast('Giving account updated!');
    } else {
      const newAcc: GivingAccount = { ...draftGiving, id: `give-${Date.now()}` };
      saveGivingAccounts([...givingAccounts, newAcc]);
      setSelectedGivingId(newAcc.id);
      showSuccessToast('Giving account added to deck');
    }
    setGivingModal({ open: false, item: null });
  };

  const handleDeleteGiving = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = await confirmDestructiveAction({
      title: 'Delete Giving Account?',
      text: 'This bank giving account will be removed from your giving deck.',
      confirmButtonText: 'Yes, Delete Account'
    });
    if (confirmed) {
      const remaining = givingAccounts.filter((g) => g.id !== id);
      saveGivingAccounts(remaining);
      if (selectedGivingId === id && remaining.length > 0) {
        setSelectedGivingId(remaining[0].id);
      }

      if (
        state.activeVerse?.isGiving &&
        (state.activeVerse.givingAccount?.id === id || state.activeVerse.id === `giving-${id}`)
      ) {
        if (remaining.length > 0) {
          handlePushGivingLive(remaining[0]);
        } else {
          updateState({ isTextCleared: true });
        }
      }

      showSuccessToast('Giving account deleted');
    }
  };

  const filteredAnnouncements = announcements.filter((a) => {
    const q = annSearch.toLowerCase();
    return (
      (a.title || '').toLowerCase().includes(q) ||
      (a.details || []).some((d) => d.toLowerCase().includes(q)) ||
      (a.venue || '').toLowerCase().includes(q)
    );
  });

  const filteredGiving = givingAccounts.filter((g) => {
    const q = givingSearch.toLowerCase();
    return (
      givingTitle(g).toLowerCase().includes(q) ||
      g.bankName.toLowerCase().includes(q) ||
      g.accountNumber.includes(q) ||
      Boolean(g.bankName2 && g.bankName2.toLowerCase().includes(q)) ||
      Boolean(g.accountNumber2 && g.accountNumber2.includes(q))
    );
  });

  const filteredPrayers = prayers.filter((p) => {
    const q = prayerSearch.toLowerCase();
    return (
      p.text.toLowerCase().includes(q) ||
      (p.label || '').toLowerCase().includes(q) ||
      (p.reference || '').toLowerCase().includes(q)
    );
  });

  const isAnnLive = (ann: AnnouncementItem) =>
    Boolean(state.isOnAir && state.activeVerse?.isAnnouncement && state.activeVerse?.announcement?.id === ann.id);

  const isPrayerLive = (p: PrayerPointItem) =>
    Boolean(state.isOnAir && state.activeVerse?.isPrayerPoint && state.activeVerse?.prayerPoint?.id === p.id);

  const isGivingLive = (acc: GivingAccount) =>
    Boolean(state.isOnAir && state.activeVerse?.isGiving && state.activeVerse?.givingAccount?.id === acc.id);

  return (
    <div className="flex-1 flex overflow-hidden bg-[#f5f3ee] dark:bg-[#0c0e14] text-[#141926] dark:text-slate-100 select-none">
      {/* COLUMN 1: PLAYLIST DECK */}
      <div className="w-[345px] shrink-0 border-r border-stone-200/90 dark:border-slate-800/80 flex flex-col bg-[#fbfaf7] dark:bg-[#0f1118]">
        <div className="p-2.5 border-b border-stone-200/90 dark:border-slate-800/80 space-y-2">
          <div className="flex rounded-lg bg-[#efece4] dark:bg-slate-900/90 p-0.5 border border-stone-200/90 dark:border-slate-800 gap-0.5">
            <button
              onClick={() => setDeckTab('announcements')}
              className={`flex-[1.35] py-1.5 px-1.5 rounded-md font-bold text-[10.5px] flex items-center justify-center gap-1 transition cursor-pointer ${
                deckTab === 'announcements'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Megaphone className="w-3 h-3 shrink-0" />
              <span className="truncate">Announcements</span>
            </button>
            <button
              onClick={() => setDeckTab('prayers')}
              className={`flex-1 py-1.5 px-1 rounded-md font-bold text-[10.5px] flex items-center justify-center gap-1 transition cursor-pointer ${
                deckTab === 'prayers'
                  ? 'bg-fuchsia-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Flame className="w-3 h-3 shrink-0" />
              <span className="truncate">Prayer</span>
            </button>
            <button
              onClick={() => setDeckTab('giving')}
              className={`flex-1 py-1.5 px-1 rounded-md font-bold text-[10.5px] flex items-center justify-center gap-1 transition cursor-pointer ${
                deckTab === 'giving'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <CreditCard className="w-3 h-3 shrink-0" />
              <span className="truncate">Offering</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3 h-3 text-slate-400 dark:text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={
                  deckTab === 'announcements'
                    ? 'Search announcements...'
                    : deckTab === 'prayers'
                    ? 'Search prayer points...'
                    : 'Search accounts...'
                }
                value={deckTab === 'announcements' ? annSearch : deckTab === 'prayers' ? prayerSearch : givingSearch}
                onChange={(e) =>
                  deckTab === 'announcements'
                    ? setAnnSearch(e.target.value)
                    : deckTab === 'prayers'
                    ? setPrayerSearch(e.target.value)
                    : setGivingSearch(e.target.value)
                }
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg pl-7 pr-2.5 py-1 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500/60"
              />
            </div>

            {deckTab !== 'giving' && (
              <button
                onClick={() => setBulkModal(deckTab)}
                className="flex items-center gap-1 px-2 py-1 rounded font-bold text-[11px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition shrink-0 cursor-pointer"
                title={deckTab === 'announcements' ? 'Bulk paste multiple announcements at once' : 'Bulk paste multiple prayer points at once'}
              >
                <ClipboardPaste className="w-3 h-3" />
                <span>Bulk</span>
              </button>
            )}

            <button
              onClick={() =>
                deckTab === 'announcements'
                  ? setAnnModal({ open: true, item: null })
                  : deckTab === 'prayers'
                  ? setPrayerModal({ open: true, item: null })
                  : setGivingModal({ open: true, item: null })
              }
              className={`flex items-center gap-1 px-2.5 py-1 rounded font-bold text-[11px] transition shadow-md shrink-0 ${
                deckTab === 'announcements'
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : deckTab === 'prayers'
                  ? 'bg-fuchsia-500 hover:bg-fuchsia-400 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {deckTab === 'announcements' ? (
            <AnnouncementsList
              announcements={filteredAnnouncements}
              selectedAnnId={selectedAnnId}
              isAnnLive={isAnnLive}
              onSelect={setSelectedAnnId}
              onPushLive={handlePushAnnLive}
              onEdit={(item) => setAnnModal({ open: true, item })}
              onDelete={handleDeleteAnn}
            />
          ) : deckTab === 'prayers' ? (
            <PrayerPointsList
              prayers={filteredPrayers}
              selectedPrayerId={selectedPrayerId}
              isPrayerLive={isPrayerLive}
              onSelect={setSelectedPrayerId}
              onPushLive={handlePushPrayerLive}
              onEdit={(item) => setPrayerModal({ open: true, item })}
              onDelete={handleDeletePrayer}
            />
          ) : (
            <GivingAccountsList
              accounts={filteredGiving}
              selectedGivingId={selectedGivingId}
              isGivingLive={isGivingLive}
              onSelect={setSelectedGivingId}
              onPushLive={handlePushGivingLive}
              onEdit={(item) => setGivingModal({ open: true, item })}
              onDelete={handleDeleteGiving}
            />
          )}
        </div>
      </div>

      {/* COLUMN 2: ACTIVE ITEM STAGING & PREVIEW */}
      <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-[#0c0e14]">
        <div className="h-11 px-3 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between bg-white dark:bg-[#11141d] shrink-0 gap-2">
          <div className="flex items-center gap-1.5 shrink-0">
            {deckTab === 'announcements' ? (
              <>
                <button
                  onClick={() => selectedAnnouncement && handlePushAnnLive(selectedAnnouncement)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs transition shadow-md whitespace-nowrap cursor-pointer ${
                    selectedAnnouncement && isAnnLive(selectedAnnouncement)
                      ? 'bg-emerald-500 text-slate-950 ring-1 ring-emerald-400'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  <Play className="w-3 h-3 fill-current shrink-0" />
                  <span>{selectedAnnouncement && isAnnLive(selectedAnnouncement) ? 'LIVE (Space)' : 'PUSH LIVE'}</span>
                </button>

                <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 mx-0.5" />

                <button
                  onClick={handlePrevAnn}
                  title="Previous Announcement (←)"
                  className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleNextAnn}
                  title="Next Announcement (→)"
                  className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : deckTab === 'prayers' ? (
              <>
                <button
                  onClick={() => selectedPrayer && handlePushPrayerLive(selectedPrayer)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs transition shadow-md whitespace-nowrap cursor-pointer ${
                    selectedPrayer && isPrayerLive(selectedPrayer)
                      ? 'bg-emerald-500 text-slate-950 ring-1 ring-emerald-400'
                      : 'bg-fuchsia-500 hover:bg-fuchsia-400 text-white'
                  }`}
                >
                  <Play className="w-3 h-3 fill-current shrink-0" />
                  <span>{selectedPrayer && isPrayerLive(selectedPrayer) ? 'PRAYER ON AIR (Space)' : 'PUSH PRAYER LIVE'}</span>
                </button>

                <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 mx-0.5" />

                <button
                  onClick={handlePrevPrayer}
                  title="Previous Prayer Point (←)"
                  className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleNextPrayer}
                  title="Next Prayer Point (→)"
                  className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <button
                onClick={() => selectedGiving && handlePushGivingLive(selectedGiving)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs transition shadow-md whitespace-nowrap cursor-pointer ${
                  selectedGiving && isGivingLive(selectedGiving)
                    ? 'bg-emerald-500 text-slate-950 ring-1 ring-emerald-400'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                <Play className="w-3 h-3 fill-current shrink-0" />
                <span>{selectedGiving && isGivingLive(selectedGiving) ? 'ON AIR LIVE (Space)' : 'PUSH GIVING LIVE'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {deckTab === 'announcements' ? (
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-0.5">
                <button
                  onClick={() => setIsAutoLooping(!isAutoLooping)}
                  className={`flex items-center gap-1 text-[11px] font-bold transition whitespace-nowrap cursor-pointer ${
                    isAutoLooping ? 'text-amber-600 dark:text-amber-400' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <RotateCw className={`w-3 h-3 ${isAutoLooping ? 'animate-spin' : ''}`} />
                  <span>{isAutoLooping ? 'Looping' : 'Loop'}</span>
                </button>

                <select
                  value={loopIntervalSec}
                  onChange={(e) => setLoopIntervalSec(Number(e.target.value))}
                  disabled={isAutoLooping}
                  className="bg-white dark:bg-slate-800 text-[10px] text-slate-700 dark:text-slate-300 rounded px-1 py-0.5 border border-slate-300 dark:border-slate-700 focus:outline-none font-mono"
                >
                  <option value={5}>5s</option>
                  <option value={8}>8s</option>
                  <option value={12}>12s</option>
                  <option value={20}>20s</option>
                </select>
              </div>
            ) : deckTab === 'prayers' ? (
              <span className="text-[11px] font-bold text-fuchsia-600 dark:text-fuchsia-400">Opening Prayer Display</span>
            ) : (
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">Church Offering Display</span>
            )}
          </div>
        </div>

        {isAutoLooping && deckTab === 'announcements' && (
          <div className="h-0.5 w-full bg-slate-200 dark:bg-slate-900">
            <div
              className="h-full bg-amber-500 dark:bg-amber-400 transition-all duration-100 ease-linear shadow-[0_0_8px_rgba(251,191,36,0.6)]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center justify-start bg-slate-50 dark:bg-[#090a0f]">
          {deckTab === 'announcements' && selectedAnnouncement ? (
            <div className="w-full max-w-4xl space-y-3 py-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wide line-clamp-2">
                    {realTitle(selectedAnnouncement) ?? 'Untitled announcement'}
                  </h1>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                    {stripSentence(selectedAnnouncement) || 'Nothing to say on the strip yet. Edit to add a sentence.'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setAnnModal({ open: true, item: selectedAnnouncement })}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-700 dark:text-amber-400 font-bold text-xs transition border border-slate-300 dark:border-slate-700 cursor-pointer"
                    title="Edit this announcement"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={(e) => handleDeleteAnn(selectedAnnouncement.id, e)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 font-bold text-xs transition border border-rose-200 dark:border-rose-800/50 cursor-pointer"
                    title="Delete this announcement"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <figure className="space-y-1">
                  <figcaption className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Strip over the camera ({state.ribbonHeight || '30%'})
                  </figcaption>
                  <ScreenMonitor state={{ ...state, displayMode: 'lower-third' }} verse={announcementVerse(selectedAnnouncement)} />
                </figure>
                <figure className="space-y-1">
                  <figcaption className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Full screen</figcaption>
                  <ScreenMonitor state={{ ...state, displayMode: 'full' }} verse={announcementVerse(selectedAnnouncement)} />
                </figure>
              </div>
            </div>
          ) : deckTab === 'prayers' && selectedPrayer ? (
            <div className="w-full max-w-4xl space-y-3 py-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    {selectedPrayer.label || 'OPENING PRAYER'}
                  </p>
                  <h1 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wide line-clamp-2">
                    {selectedPrayer.text}
                  </h1>
                  {selectedPrayer.reference && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">{selectedPrayer.reference}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setPrayerModal({ open: true, item: selectedPrayer })}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-fuchsia-700 dark:text-fuchsia-300 font-bold text-xs transition border border-slate-300 dark:border-slate-700 cursor-pointer"
                    title="Edit this prayer point"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={(e) => handleDeletePrayer(selectedPrayer.id, e)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 font-bold text-xs transition border border-rose-200 dark:border-rose-800/50 cursor-pointer"
                    title="Delete this prayer point"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <figure className="space-y-1">
                  <figcaption className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Strip over the camera ({state.ribbonHeight || '30%'})
                  </figcaption>
                  <ScreenMonitor state={{ ...state, displayMode: 'lower-third' }} verse={prayerVerse(selectedPrayer)} />
                </figure>
                <figure className="space-y-1">
                  <figcaption className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Full screen</figcaption>
                  <ScreenMonitor state={{ ...state, displayMode: 'full' }} verse={prayerVerse(selectedPrayer)} />
                </figure>
              </div>
            </div>
          ) : deckTab === 'giving' && selectedGiving ? (
            <div className="w-full max-w-4xl space-y-3 py-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wide line-clamp-2">
                    {givingTitle(selectedGiving) || 'Unnamed account'}
                  </h1>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {givingLines(selectedGiving)
                      .map((l) => `${l.number} · ${l.bank}`)
                      .join('   |   ')}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setGivingModal({ open: true, item: selectedGiving })}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-400 font-bold text-xs transition border border-slate-300 dark:border-slate-700 cursor-pointer"
                    title="Edit this account"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={(e) => handleDeleteGiving(selectedGiving.id, e)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 font-bold text-xs transition border border-rose-200 dark:border-rose-800/50 cursor-pointer"
                    title="Delete this account"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <figure className="space-y-1">
                  <figcaption className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Strip over the camera ({state.ribbonHeight || '30%'})
                  </figcaption>
                  <ScreenMonitor state={{ ...state, displayMode: 'lower-third' }} verse={givingVerse(selectedGiving)} />
                </figure>
                <figure className="space-y-1">
                  <figcaption className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full screen</figcaption>
                  <ScreenMonitor state={{ ...state, displayMode: 'full' }} verse={givingVerse(selectedGiving)} />
                </figure>
              </div>
            </div>
          ) : (
            <div className="text-center text-slate-500 py-12">
              <Megaphone className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-xs">Select an item to preview</p>
            </div>
          )}
        </div>
      </div>

      {annModal.open && (
        <AnnouncementModal
          key={annModal.item?.id ?? 'new-ann'}
          editingAnn={annModal.item}
          state={state}
          onSave={handleSaveAnn}
          onDelete={handleDeleteAnn}
          onClose={() => setAnnModal({ open: false, item: null })}
        />
      )}

      {givingModal.open && (
        <GivingAccountModal
          key={givingModal.item?.id ?? 'new-giving'}
          editingGiving={givingModal.item}
          state={state}
          onSave={handleSaveGiving}
          onClose={() => setGivingModal({ open: false, item: null })}
        />
      )}

      {prayerModal.open && (
        <PrayerPointModal
          key={prayerModal.item?.id ?? 'new-prayer'}
          editingPrayer={prayerModal.item}
          state={state}
          onSave={handleSavePrayer}
          onDelete={handleDeletePrayer}
          onClose={() => setPrayerModal({ open: false, item: null })}
        />
      )}

      {bulkModal && (
        <BulkPasteModal
          mode={bulkModal}
          onImport={handleBulkImport}
          onClose={() => setBulkModal(null)}
        />
      )}
    </div>
  );
};
