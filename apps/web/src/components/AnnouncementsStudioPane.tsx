import React, { useState, useEffect, useRef } from 'react';
import { 
  Megaphone, Plus, Search, Play, ArrowRight, ArrowLeft, RotateCw, 
  CreditCard, X, Trash2, Edit3, Copy, Check, ChevronRight
} from 'lucide-react';
import { SAMPLE_ANNOUNCEMENTS, AnnouncementItem } from '../data/sampleAnnouncements';
import { GivingAccount } from '../data/sampleData';
import { StudioState, DEFAULT_GIVING_ACCOUNTS } from '../stores/studioStore';
import { LoveWorldRibbon } from './LoveWorldRibbon';
import { confirmDestructiveAction, confirmSaveAction, showSuccessToast } from '../utils/alerts';
import { announcementLiveText, countExtras, realTitle, stripSentence } from '../utils/announcementText';
import { DEFAULT_GIVING_TITLE, ESPEES_BANK_LABEL, defaultGivingTitle, givingLines, givingLiveText, givingTitle, isEspees } from '../utils/givingText';
import { ScreenMonitor } from './ScreenMonitor';
import { VerseItem } from '../data/sampleData';

interface AnnouncementsStudioPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

const STORAGE_KEY_ANN = 'rhemaverse_custom_announcements';
const STORAGE_KEY_GIVING = 'rhemaverse_custom_giving_accounts';
const ESPEES_ADDED_FLAG = 'rhemaverse_espees_placeholder_added';

export const AnnouncementsStudioPane: React.FC<AnnouncementsStudioPaneProps> = ({ state, updateState }) => {
  // Master Tab: 'announcements' vs 'giving'
  const [deckTab, setDeckTab] = useState<'announcements' | 'giving'>('announcements');

  // --- Announcements State ---
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ANN);
      if (saved) {
        const parsed: AnnouncementItem[] = JSON.parse(saved);
        return parsed.map((a) => {
          let updated = { ...a };
          // Clean up any legacy default placeholder titles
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
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Auto-carousel timer
  const [isAutoLooping, setIsAutoLooping] = useState(false);
  const [loopIntervalSec, setLoopIntervalSec] = useState<number>(8);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const loopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Announcement Modal State (Every field optional)
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [editingAnn, setEditingAnn] = useState<AnnouncementItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formBody, setFormBody] = useState('');
  const [showExtras, setShowExtras] = useState(false);
  const [formDateTime, setFormDateTime] = useState('');
  const [formVenue, setFormVenue] = useState('');
  const [formDetails, setFormDetails] = useState('');
  const [formCta, setFormCta] = useState('');

  // Giving Account Modal State (Account Name on top, Account Number, Bank + Optional 2nd Account)
  const [showGivingModal, setShowGivingModal] = useState(false);
  const [editingGiving, setEditingGiving] = useState<GivingAccount | null>(null);
  const [givingBank, setGivingBank] = useState('');
  const [givingAccountNum, setGivingAccountNum] = useState('');
  const [givingAccountName, setGivingAccountName] = useState('');
  // The plate's title tab, and plate vs the older full-width band
  const [givingPlateHeading, setGivingPlateHeading] = useState(DEFAULT_GIVING_TITLE);
  const [givingStyle, setGivingStyle] = useState<'plate' | 'band'>('plate');
  const [givingKind, setGivingKind] = useState<'bank' | 'espees'>('bank');
  const espeesForm = givingKind === 'espees';
  
  // 2nd Account toggle & inputs
  const [hasSecondAccount, setHasSecondAccount] = useState(false);
  const [givingBank2, setGivingBank2] = useState('');
  const [givingAccountNum2, setGivingAccountNum2] = useState('');
  const [givingAccountName2, setGivingAccountName2] = useState('');

  const selectedAnnouncement = announcements.find((a) => a.id === selectedAnnId) || announcements[0];
  const selectedGiving = givingAccounts.find((g) => g.id === selectedGivingId) || givingAccounts[0];

  // Save announcements
  const saveAnnouncements = (newItems: AnnouncementItem[]) => {
    setAnnouncements(newItems);
    try {
      localStorage.setItem(STORAGE_KEY_ANN, JSON.stringify(newItems));
    } catch (err) {
      console.error('Failed to save announcements', err);
    }
  };

  // Save giving accounts
  const saveGivingAccounts = (newAccounts: GivingAccount[]) => {
    setGivingAccounts(newAccounts);
    updateState({ givingAccounts: newAccounts });
    try {
      localStorage.setItem(STORAGE_KEY_GIVING, JSON.stringify(newAccounts));
    } catch (err) {
      console.error('Failed to save giving accounts', err);
    }
  };

  // Push announcement to live broadcast
  const handlePushAnnLive = (ann: AnnouncementItem) => {
    setSelectedAnnId(ann.id);
    const displayText = announcementLiveText(ann);

    updateState({
      activeVerse: {
        id: `announcement-${ann.id}`,
        book: 'ANNOUNCEMENTS',
        chapter: 1,
        verse: 1,
        translation: 'ANNOUNCEMENT',
        confidence: 100,
        text: displayText,
        isAnnouncement: true,
        announcement: ann
      },
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
  };

  // Push church giving account to live broadcast
  const handlePushGivingLive = (giving: GivingAccount) => {
    setSelectedGivingId(giving.id);
    updateState({
      activeVerse: { ...givingVerse(giving), id: `giving-${giving.id}` },
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
  };

  // Step to Next Announcement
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

  // Step to Prev Announcement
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
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deckTab, selectedAnnId, selectedGivingId, announcements, givingAccounts, state.isOnAir]);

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

  // --- Announcement Modal Handlers (100% Optional Fields) ---
  const openAnnModal = (item?: AnnouncementItem) => {
    if (item) {
      setEditingAnn(item);
      const isGeneric = !item.title || item.title.trim().toUpperCase() === 'CHURCH ANNOUNCEMENT' || item.title.trim().toUpperCase() === 'ANNOUNCEMENT';
      setFormTitle(isGeneric ? '' : (item.title || ''));
      setFormBody(item.body || '');
      setFormDateTime(item.dateTime || '');
      setFormVenue(item.venue || '');
      setFormDetails(item.details ? item.details.join('\n') : '');
      setFormCta(item.ctaOrContact || '');
    } else {
      setEditingAnn(null);
      setFormTitle('');
      setFormBody('');
      setFormDateTime('');
      setFormVenue('');
      setFormDetails('');
      setFormCta('');
    }
    setShowExtras(false);
    setShowAnnModal(true);
  };

  const handleSaveAnnModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const detailsArray = formDetails
      .split('\n')
      .map(d => d.trim())
      .filter(Boolean);

    // If user deleted or emptied headline, keep it empty (never force "CHURCH ANNOUNCEMENT")
    const trimmedTitle = formTitle.trim();
    const finalTitle = trimmedTitle && trimmedTitle.toUpperCase() !== 'CHURCH ANNOUNCEMENT' ? trimmedTitle : undefined;
    const confirmName = finalTitle || formBody.trim() || 'Announcement';

    if (editingAnn) {
      // Reconfirmation via SweetAlert2
      const confirmed = await confirmSaveAction({
        title: 'Save Announcement Changes?',
        text: `Do you want to save the updates to "${confirmName}"? If currently live on air, it will immediately reflect on all broadcast screens.`,
        confirmButtonText: 'Yes, Save Changes',
        cancelButtonText: 'Cancel'
      });
      if (!confirmed) return;

      const updatedAnnItem: AnnouncementItem = {
        ...editingAnn,
        title: finalTitle,
        body: formBody.trim() || undefined,
        dateTime: formDateTime.trim() || undefined,
        venue: formVenue.trim() || undefined,
        details: detailsArray,
        ctaOrContact: formCta.trim() || undefined
      };

      const updated = announcements.map(a => {
        if (a.id === editingAnn.id) {
          return updatedAnnItem;
        }
        return a;
      });
      saveAnnouncements(updated);

      // CRITICAL: Immediately update live activeVerse if this announcement is currently on air!
      if (
        state.activeVerse?.isAnnouncement &&
        (state.activeVerse.announcement?.id === editingAnn.id || state.activeVerse.id === `announcement-${editingAnn.id}`)
      ) {
        const liveText = announcementLiveText(updatedAnnItem);

        updateState({
          activeVerse: {
            ...state.activeVerse,
            text: liveText,
            announcement: updatedAnnItem
          }
        });
      }

      showSuccessToast('Announcement changes saved!');
    } else {
      const newAnn: AnnouncementItem = {
        id: `ann-${Date.now()}`,
        title: finalTitle,
        body: formBody.trim() || undefined,
        dateTime: formDateTime.trim() || undefined,
        venue: formVenue.trim() || undefined,
        details: detailsArray,
        ctaOrContact: formCta.trim() || undefined,
        active: true,
        order: announcements.length + 1
      };
      saveAnnouncements([...announcements, newAnn]);
      setSelectedAnnId(newAnn.id);
      showSuccessToast('Announcement added to deck');
    }
    setShowAnnModal(false);
  };

  const handleDeleteAnn = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const targetAnn = announcements.find(a => a.id === id);
    const confirmed = await confirmDestructiveAction({
      title: 'Delete Announcement?',
      text: `Are you sure you want to delete "${targetAnn?.title || 'this announcement'}"? This action cannot be undone.`,
      confirmButtonText: 'Yes, Delete'
    });
    if (confirmed) {
      const remaining = announcements.filter(a => a.id !== id);
      saveAnnouncements(remaining);
      if (selectedAnnId === id && remaining.length > 0) {
        setSelectedAnnId(remaining[0].id);
      }

      // If the deleted announcement was currently on air, switch or clear it immediately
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

  // --- Giving Modal Handlers (Account Name, Account Number, Bank) ---
  const openGivingModal = (acc?: GivingAccount) => {
    if (acc) {
      setEditingGiving(acc);
      setGivingBank(acc.bankName || '');
      setGivingAccountNum(acc.accountNumber || '');
      // Older accounts kept the top line in "purpose"
      setGivingAccountName(givingTitle(acc));
      setGivingPlateHeading(acc.title || defaultGivingTitle(acc));
      setGivingStyle(acc.style === 'band' ? 'band' : 'plate');
      setGivingKind(isEspees(acc) ? 'espees' : 'bank');

      if (acc.bankName2 && acc.accountNumber2) {
        setHasSecondAccount(true);
        setGivingBank2(acc.bankName2);
        setGivingAccountNum2(acc.accountNumber2);
        setGivingAccountName2(acc.accountName2 || '');
      } else {
        setHasSecondAccount(false);
        setGivingBank2('');
        setGivingAccountNum2('');
        setGivingAccountName2('');
      }
    } else {
      setEditingGiving(null);
      setGivingBank('');
      setGivingAccountNum('');
      setGivingAccountName('');
      setGivingPlateHeading(DEFAULT_GIVING_TITLE);
      setGivingStyle('plate');
      setGivingKind('bank');
      setHasSecondAccount(false);
      setGivingBank2('');
      setGivingAccountNum2('');
      setGivingAccountName2('');
    }
    setShowGivingModal(true);
  };

  const handleSaveGivingModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftGiving.accountNumber || !draftGiving.accountName || !draftGiving.bankName) return;

    if (editingGiving) {
      const confirmed = await confirmSaveAction({
        title: 'Save Giving Account Changes?',
        text: 'Do you want to save the updates to this church giving account?',
        confirmButtonText: 'Yes, Save Changes',
        cancelButtonText: 'Cancel'
      });
      if (!confirmed) return;

      // The old "purpose" label is dropped: the account name is now the top line
      const updatedGivingItem: GivingAccount = { ...draftGiving, id: editingGiving.id };

      const updated = givingAccounts.map(g => {
        if (g.id === editingGiving.id) {
          return updatedGivingItem;
        }
        return g;
      });
      saveGivingAccounts(updated);

      // If currently on air, update live activeVerse immediately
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
      const updated = [...givingAccounts, newAcc];
      saveGivingAccounts(updated);
      setSelectedGivingId(newAcc.id);
      showSuccessToast('Giving account added to deck');
    }
    setShowGivingModal(false);
  };

  const handleDeleteGiving = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = await confirmDestructiveAction({
      title: 'Delete Giving Account?',
      text: 'This bank giving account will be removed from your giving deck.',
      confirmButtonText: 'Yes, Delete Account'
    });
    if (confirmed) {
      const remaining = givingAccounts.filter(g => g.id !== id);
      saveGivingAccounts(remaining);
      if (selectedGivingId === id && remaining.length > 0) {
        setSelectedGivingId(remaining[0].id);
      }

      // If currently on air, clear or switch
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

  const handleCopyAccount = (text: string, id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filtered lists
  // An announcement as the item the screens render (previews use the same renderer as the screens)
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

  // What the editor would save, so its strip preview updates as the operator types
  const draftAnn: AnnouncementItem = {
    id: editingAnn?.id ?? 'draft',
    title: formTitle.trim() || undefined,
    body: formBody.trim() || undefined,
    dateTime: formDateTime.trim() || undefined,
    venue: formVenue.trim() || undefined,
    details: formDetails.split('\n').map((d) => d.trim()).filter(Boolean),
    ctaOrContact: formCta.trim() || undefined,
    active: true,
    order: 0
  };

  // An offering account as the item the screens render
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

  // What the giving editor would save, so its strip preview updates as the operator types
  const bank1 = espeesForm ? ESPEES_BANK_LABEL : givingBank.trim();
  const bank2 = espeesForm ? ESPEES_BANK_LABEL : givingBank2.trim();
  const secondOn = hasSecondAccount && Boolean(givingAccountNum2.trim() && bank2);
  const draftGiving: GivingAccount = {
    id: editingGiving?.id ?? 'draft',
    accountName: givingAccountName.trim(),
    accountNumber: givingAccountNum.trim(),
    bankName: bank1,
    accountName2: secondOn ? givingAccountName2.trim() || undefined : undefined,
    accountNumber2: secondOn ? givingAccountNum2.trim() : undefined,
    bankName2: secondOn ? bank2 : undefined,
    // Saved only when they differ from the defaults
    title: givingPlateHeading.trim() && givingPlateHeading.trim() !== defaultGivingTitle({ kind: givingKind }) ? givingPlateHeading.trim() : undefined,
    style: givingStyle === 'band' ? 'band' : undefined,
    kind: espeesForm ? 'espees' : undefined
  };

  const filteredAnnouncements = announcements.filter((a) => {
    const q = annSearch.toLowerCase();
    const titleMatch = (a.title || '').toLowerCase().includes(q);
    const detailsMatch = (a.details || []).some(d => d.toLowerCase().includes(q));
    const venueMatch = (a.venue || '').toLowerCase().includes(q);
    return titleMatch || detailsMatch || venueMatch;
  });

  const filteredGiving = givingAccounts.filter((g) => {
    const q = givingSearch.toLowerCase();
    return (
      givingTitle(g).toLowerCase().includes(q) ||
      g.bankName.toLowerCase().includes(q) ||
      g.accountNumber.includes(q) ||
      (g.bankName2 && g.bankName2.toLowerCase().includes(q)) ||
      (g.accountNumber2 && g.accountNumber2.includes(q))
    );
  });

  const isAnnLive = (ann: AnnouncementItem) => {
    return state.isOnAir && 
           state.activeVerse?.isAnnouncement && 
           state.activeVerse?.announcement?.id === ann.id;
  };

  const isGivingLive = (acc: GivingAccount) => {
    return state.isOnAir && 
           state.activeVerse?.isGiving && 
           state.activeVerse?.givingAccount?.id === acc.id;
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-[#0c0e14] text-slate-100 select-none">
      {/* COLUMN 1: PLAYLIST DECK (Fixed width 310px, zero horizontal overflow) */}
      <div className="w-[310px] shrink-0 border-r border-slate-800/80 flex flex-col bg-[#0f1118]">
        {/* Top Segmented Tab Switcher */}
        <div className="p-2.5 border-b border-slate-800/80 space-y-2">
          <div className="flex rounded-lg bg-slate-900/90 p-0.5 border border-slate-800">
            <button
              onClick={() => setDeckTab('announcements')}
              className={`flex-1 py-1.5 px-1.5 rounded-md font-bold text-[11px] flex items-center justify-center gap-1.5 transition ${
                deckTab === 'announcements'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Announcements</span>
            </button>
            <button
              onClick={() => setDeckTab('giving')}
              className={`flex-1 py-1.5 px-1.5 rounded-md font-bold text-[11px] flex items-center justify-center gap-1.5 transition ${
                deckTab === 'giving'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Offering Accounts</span>
            </button>
          </div>

          {/* Action Header & Search */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3 h-3 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={deckTab === 'announcements' ? 'Search announcements...' : 'Search accounts...'}
                value={deckTab === 'announcements' ? annSearch : givingSearch}
                onChange={(e) => deckTab === 'announcements' ? setAnnSearch(e.target.value) : setGivingSearch(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-7 pr-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/60"
              />
            </div>

            <button
              onClick={() => deckTab === 'announcements' ? openAnnModal() : openGivingModal()}
              className={`flex items-center gap-1 px-2.5 py-1 rounded font-bold text-[11px] transition shadow-md shrink-0 ${
                deckTab === 'announcements'
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>

        {/* List Content: Announcements or Giving Accounts */}
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {deckTab === 'announcements' ? (
            /* ANNOUNCEMENTS LIST (LINE AFTER LINE, NO BADGES OR PILLS) */
            <>
              {filteredAnnouncements.map((ann, idx) => {
                const isSelected = ann.id === selectedAnnId;
                const live = isAnnLive(ann);

                return (
                  <div
                    key={ann.id}
                    onClick={() => setSelectedAnnId(ann.id)}
                    className={`p-2.5 rounded-lg border transition-all cursor-pointer relative group ${
                      live
                        ? 'bg-emerald-950/30 border-emerald-500/60 ring-1 ring-emerald-500/30'
                        : isSelected
                        ? 'bg-slate-800/90 border-amber-500/50'
                        : 'bg-slate-900/60 border-slate-800/70 hover:bg-slate-800/50 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-mono text-slate-500">#{idx + 1}</span>

                      {live ? (
                        <span className="text-emerald-400 text-[10px] font-black uppercase tracking-wider animate-pulse">
                          ● ON AIR
                        </span>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePushAnnLive(ann);
                          }}
                          className="opacity-0 group-hover:opacity-100 flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition"
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span>Push Live</span>
                        </button>
                      )}
                    </div>

                    {/* Clean text lines: Title, Date, Venue, or Broadcast Sentence */}
                    <h3 className="text-xs font-bold text-slate-100 mt-1 line-clamp-1">
                      {realTitle(ann) ?? 'Untitled announcement'}
                    </h3>

                    {stripSentence(ann) && (
                      <p className="text-[10px] text-slate-300 font-medium mt-0.5 line-clamp-2">{stripSentence(ann)}</p>
                    )}

                    <div className="mt-1.5 pt-1.5 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                      <span>{countExtras(ann) > 0 ? 'Strip + full-screen extras' : 'Strip only'}</span>
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openAnnModal(ann);
                          }}
                          className="hover:text-amber-400 p-0.5"
                          title="Edit"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteAnn(ann.id, e)}
                          className="hover:text-rose-400 p-0.5"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredAnnouncements.length === 0 && (
                <div className="text-center py-10 text-slate-500 text-xs">
                  <Megaphone className="w-7 h-7 mx-auto mb-2 opacity-30" />
                  <p>No announcements found</p>
                </div>
              )}
            </>
          ) : (
            /* CHURCH GIVING ACCOUNTS LIST (LINE AFTER LINE, NO PILLS OR BADGES) */
            <>
              {filteredGiving.map((acc) => {
                const isSelected = acc.id === selectedGivingId;
                const live = isGivingLive(acc);

                return (
                  <div
                    key={acc.id}
                    onClick={() => setSelectedGivingId(acc.id)}
                    className={`p-2.5 rounded-lg border transition-all cursor-pointer relative group ${
                      live
                        ? 'bg-emerald-950/40 border-emerald-400/70 ring-1 ring-emerald-400/50'
                        : isSelected
                        ? 'bg-slate-800/90 border-emerald-500/50'
                        : 'bg-slate-900/60 border-slate-800/70 hover:bg-slate-800/50 hover:border-slate-700'
                    }`}
                  >
                    {/* Line 1: Account name (the top line on screen) */}
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="text-xs font-bold text-amber-300 uppercase tracking-wide truncate">
                        {givingTitle(acc)}
                      </span>

                      {live ? (
                        <span className="text-emerald-400 text-[10px] font-black uppercase tracking-wider animate-pulse">
                          ● ON AIR
                        </span>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePushGivingLive(acc);
                          }}
                          className="opacity-0 group-hover:opacity-100 flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[10px] transition"
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span>Push Live</span>
                        </button>
                      )}
                    </div>

                    {/* Each account: number (with copy), bank — and its own name when it differs */}
                    {givingLines(acc).map((l, i) => (
                      <div key={i} className={`space-y-0.5 ${i > 0 ? 'pt-2 mt-1.5 border-t border-slate-800/50' : 'pt-0.5'}`}>
                        {i > 0 && l.name !== givingTitle(acc) && <p className="text-[10px] font-bold text-amber-300/80 uppercase truncate">{l.name}</p>}
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-mono font-black text-white tracking-wider">{l.number}</span>
                          <button
                            onClick={(e) => handleCopyAccount(l.number, `${acc.id}-${i + 1}`, e)}
                            title="Copy account number"
                            className="text-slate-400 hover:text-white p-0.5 transition"
                          >
                            {copiedId === `${acc.id}-${i + 1}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                        <p className="text-[11px] font-semibold text-slate-300 uppercase">{l.bank}</p>
                      </div>
                    ))}

                    <div className="mt-2 pt-1.5 border-t border-slate-800/60 flex items-center justify-end text-[10px] text-slate-400">
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openGivingModal(acc);
                          }}
                          className="hover:text-emerald-400 p-0.5"
                          title="Edit"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteGiving(acc.id, e)}
                          className="hover:text-rose-400 p-0.5"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredGiving.length === 0 && (
                <div className="text-center py-10 text-slate-500 text-xs">
                  <CreditCard className="w-7 h-7 mx-auto mb-2 opacity-30" />
                  <p>No giving accounts found</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* COLUMN 2: ACTIVE ITEM STAGING & PREVIEW */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#0c0e14]">
        {/* Top Control Bar */}
        <div className="h-11 px-3 border-b border-slate-800/80 flex items-center justify-between bg-[#11141d] shrink-0 gap-2">
          {/* Left: Push Live & Steppers */}
          <div className="flex items-center gap-1.5 shrink-0">
            {deckTab === 'announcements' ? (
              <>
                <button
                  onClick={() => selectedAnnouncement && handlePushAnnLive(selectedAnnouncement)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs transition shadow-md whitespace-nowrap ${
                    isAnnLive(selectedAnnouncement)
                      ? 'bg-emerald-500 text-slate-950 ring-1 ring-emerald-400'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  <Play className="w-3 h-3 fill-current shrink-0" />
                  <span>{isAnnLive(selectedAnnouncement) ? 'LIVE (Space)' : 'PUSH LIVE'}</span>
                </button>

                <div className="h-4 w-[1px] bg-slate-800 mx-0.5" />

                <button
                  onClick={handlePrevAnn}
                  title="Previous Announcement (←)"
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleNextAnn}
                  title="Next Announcement (→)"
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <button
                onClick={() => selectedGiving && handlePushGivingLive(selectedGiving)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs transition shadow-md whitespace-nowrap ${
                  isGivingLive(selectedGiving)
                    ? 'bg-emerald-500 text-slate-950 ring-1 ring-emerald-400'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                <Play className="w-3 h-3 fill-current shrink-0" />
                <span>{isGivingLive(selectedGiving) ? 'ON AIR LIVE (Space)' : 'PUSH GIVING LIVE'}</span>
              </button>
            )}
          </div>

          {/* Right: Loop Carousel (for announcements) or Note */}
          <div className="flex items-center gap-1.5 shrink-0">
            {deckTab === 'announcements' ? (
              <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg px-2 py-0.5">
                <button
                  onClick={() => setIsAutoLooping(!isAutoLooping)}
                  className={`flex items-center gap-1 text-[11px] font-bold transition whitespace-nowrap ${
                    isAutoLooping ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <RotateCw className={`w-3 h-3 ${isAutoLooping ? 'animate-spin' : ''}`} />
                  <span>{isAutoLooping ? 'Looping' : 'Loop'}</span>
                </button>

                <select
                  value={loopIntervalSec}
                  onChange={(e) => setLoopIntervalSec(Number(e.target.value))}
                  disabled={isAutoLooping}
                  className="bg-slate-800 text-[10px] text-slate-300 rounded px-1 py-0.5 border border-slate-700 focus:outline-none font-mono"
                >
                  <option value={5}>5s</option>
                  <option value={8}>8s</option>
                  <option value={12}>12s</option>
                  <option value={20}>20s</option>
                </select>
              </div>
            ) : (
              <span className="text-[11px] font-bold text-emerald-400">
                Church Offering Display
              </span>
            )}
          </div>
        </div>

        {/* Carousel Loop Progress Bar */}
        {isAutoLooping && deckTab === 'announcements' && (
          <div className="h-0.5 w-full bg-slate-900">
            <div
              className="h-full bg-amber-400 transition-all duration-100 ease-linear shadow-[0_0_8px_rgba(251,191,36,0.6)]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        {/* Staging & Preview Area (LINE AFTER LINE, NO BADGES OR PILLS) */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center justify-start bg-[#090a0f]">
          {deckTab === 'announcements' && selectedAnnouncement ? (
            /* The selected announcement: a short header, then exactly what each screen shows */
            <div className="w-full max-w-4xl space-y-3 py-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-base font-black text-white uppercase tracking-wide line-clamp-2">
                    {realTitle(selectedAnnouncement) ?? 'Untitled announcement'}
                  </h1>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                    {stripSentence(selectedAnnouncement) || 'Nothing to say on the strip yet. Edit to add a sentence.'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => openAnnModal(selectedAnnouncement)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs transition border border-slate-700"
                    title="Edit this announcement"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={(e) => handleDeleteAnn(selectedAnnouncement.id, e)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 font-bold text-xs transition border border-rose-800/50"
                    title="Delete this announcement"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <figure className="space-y-1">
                  <figcaption className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Strip over the camera ({state.ribbonHeight || '30%'})
                  </figcaption>
                  <ScreenMonitor state={{ ...state, displayMode: 'lower-third' }} verse={announcementVerse(selectedAnnouncement)} />
                </figure>
                <figure className="space-y-1">
                  <figcaption className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full screen</figcaption>
                  <ScreenMonitor state={{ ...state, displayMode: 'full' }} verse={announcementVerse(selectedAnnouncement)} />
                </figure>
              </div>
            </div>
          ) : deckTab === 'giving' && selectedGiving ? (
            /* The selected account: a short header, then exactly what each screen shows */
            <div className="w-full max-w-4xl space-y-3 py-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-base font-black text-white uppercase tracking-wide line-clamp-2">
                    {givingTitle(selectedGiving) || 'Unnamed account'}
                  </h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {givingLines(selectedGiving)
                      .map((l) => `${l.number} · ${l.bank}`)
                      .join('   |   ')}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => openGivingModal(selectedGiving)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold text-xs transition border border-slate-700"
                    title="Edit this account"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={(e) => handleDeleteGiving(selectedGiving.id, e)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 font-bold text-xs transition border border-rose-800/50"
                    title="Delete this account"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <figure className="space-y-1">
                  <figcaption className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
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

      {/* MODAL 1: ADD / EDIT ANNOUNCEMENT (NO FANCY BADGES OR PILLS) */}
      {showAnnModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Megaphone className="w-4 h-4" />
                <span>{editingAnn ? 'Edit Announcement' : 'New Church Announcement'}</span>
              </div>
              <button
                onClick={() => setShowAnnModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAnnModal} className="space-y-3 text-xs">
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
                  <LoveWorldRibbon verse={announcementVerse(draftAnn)} isCompact={true} template={state.activeTemplate} ribbonHeight={state.ribbonHeight} />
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
                {editingAnn ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      setShowAnnModal(false);
                      handleDeleteAnn(editingAnn.id, e);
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
                    onClick={() => setShowAnnModal(false)}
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
      )}

      {/* MODAL 2: ADD / EDIT CHURCH GIVING ACCOUNT (ACCOUNT NAME, ACCOUNT NUMBER, BANK — OPTIONAL 2ND ACCOUNT) */}
      {showGivingModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <CreditCard className="w-4 h-4" />
                <span>{editingGiving ? 'Edit Giving Account' : 'Add Church Offering Account'}</span>
              </div>
              <button
                onClick={() => setShowGivingModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGivingModal} className="space-y-3 text-xs">
              {/* Bank transfer or Espees */}
              <div>
                <span className="text-slate-300 font-bold block mb-1">Type</span>
                <div className="inline-flex rounded-lg overflow-hidden border border-slate-700" role="group" aria-label="Account type">
                  {([['bank', 'Bank transfer'], ['espees', 'Espees']] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        if (value === givingKind) return;
                        // Keep a title the operator wrote; swap only the default one
                        if (!givingPlateHeading.trim() || givingPlateHeading.trim() === defaultGivingTitle({ kind: givingKind })) {
                          setGivingPlateHeading(defaultGivingTitle({ kind: value }));
                        }
                        setGivingKind(value);
                      }}
                      aria-pressed={givingKind === value}
                      className={`px-3 py-1.5 font-bold cursor-pointer transition ${givingKind === value ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {espeesForm && (
                  <p className="text-[10px] text-slate-400 mt-1">Givers open the Espees app and enter the code. The plate shows the code where a bank account shows its number.</p>
                )}
              </div>

              {/* How it shows in Ribbon mode */}
              <div>
                <span className="text-slate-300 font-bold block mb-1">On screen as</span>
                <div className="inline-flex rounded-lg overflow-hidden border border-slate-700" role="group" aria-label="Offering style">
                  {([['plate', 'Plate'], ['band', 'Full band']] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setGivingStyle(value)}
                      aria-pressed={givingStyle === value}
                      className={`px-3 py-1.5 font-bold cursor-pointer transition ${givingStyle === value ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  {givingStyle === 'plate'
                    ? 'A blue and gold plate over the camera, with the flags. Two accounts take turns.'
                    : 'The older band across the full width of the screen.'}
                </p>
              </div>

              {givingStyle === 'plate' && (
                <div>
                  <label htmlFor="give-title" className="text-slate-300 font-bold block mb-1">Title</label>
                  <input
                    id="give-title"
                    type="text"
                    placeholder={defaultGivingTitle({ kind: givingKind })}
                    value={givingPlateHeading}
                    onChange={(e) => setGivingPlateHeading(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold uppercase focus:outline-none focus:border-emerald-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">The white tab on top of the plate, e.g. change (NAIRA) to (USD).</p>
                </div>
              )}

              {/* ACCOUNT 1 — in the order the screen shows it */}
              <div className="space-y-2.5">
                <div>
                  <label htmlFor="give-name" className="text-slate-300 font-bold block mb-1">Account name</label>
                  <input
                    id="give-name"
                    type="text"
                    required
                    placeholder="e.g. TITHES, OFFERINGS, SPECIAL SEEDS, THANKSGIVING"
                    value={givingAccountName}
                    onChange={(e) => setGivingAccountName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold uppercase focus:outline-none focus:border-emerald-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">{espeesForm ? 'The church or ministry the code belongs to.' : 'Exactly as the bank has it.'}</p>
                </div>

                <div>
                  <label htmlFor="give-number" className="text-slate-300 font-bold block mb-1">{espeesForm ? 'Espees code' : 'Account number'}</label>
                  <input
                    id="give-number"
                    type="text"
                    inputMode={espeesForm ? 'text' : 'numeric'}
                    required
                    placeholder={espeesForm ? 'e.g. CEXXXX' : 'e.g. 2030081814'}
                    value={givingAccountNum}
                    onChange={(e) => setGivingAccountNum(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-base font-black tracking-widest focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {!espeesForm && (
                <div>
                  <label htmlFor="give-bank" className="text-slate-300 font-bold block mb-1">Bank</label>
                  <input
                    id="give-bank"
                    type="text"
                    required
                    placeholder="e.g. PARALLEX BANK"
                    value={givingBank}
                    onChange={(e) => setGivingBank(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold uppercase focus:outline-none focus:border-emerald-500"
                  />
                </div>
                )}
              </div>

              {/* SECOND ACCOUNT (takes turns on the plate; side by side on the full band) */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-bold select-none">
                  <input
                    type="checkbox"
                    checked={hasSecondAccount}
                    onChange={(e) => setHasSecondAccount(e.target.checked)}
                    className="rounded text-emerald-500 focus:ring-emerald-500"
                  />
                  <span>{givingStyle === 'plate' ? 'Add a second account (they take turns)' : 'Show a second account beside it'}</span>
                </label>

                {hasSecondAccount && (
                  <div className="p-3 mt-2 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2.5">
                    <div>
                      <label htmlFor="give-name2" className="text-slate-300 font-bold block mb-1">Account name</label>
                      <input
                        id="give-name2"
                        type="text"
                        placeholder="Leave empty if it's the same name"
                        value={givingAccountName2}
                        onChange={(e) => setGivingAccountName2(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold uppercase focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label htmlFor="give-number2" className="text-slate-300 font-bold block mb-1">{espeesForm ? 'Espees code' : 'Account number'}</label>
                      <input
                        id="give-number2"
                        type="text"
                        inputMode={espeesForm ? 'text' : 'numeric'}
                        required
                        placeholder={espeesForm ? 'e.g. CEXXXX' : 'e.g. 0098765432'}
                        value={givingAccountNum2}
                        onChange={(e) => setGivingAccountNum2(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-base font-black tracking-widest focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {!espeesForm && (
                    <div>
                      <label htmlFor="give-bank2" className="text-slate-300 font-bold block mb-1">Bank</label>
                      <input
                        id="give-bank2"
                        type="text"
                        required
                        placeholder="e.g. ACCESS BANK"
                        value={givingBank2}
                        onChange={(e) => setGivingBank2(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold uppercase focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Strip preview</span>
                <div
                  className="rounded-lg overflow-hidden border border-slate-800 bg-[#090a10] flex flex-col justify-end"
                  style={{ aspectRatio: state.ribbonHeight === '35%' ? 16 / (9 * 0.35) : 16 / (9 * 0.3) }}
                >
                  <LoveWorldRibbon verse={givingVerse(draftGiving)} isCompact={true} template={state.activeTemplate} ribbonHeight={state.ribbonHeight} />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGivingModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition shadow-lg"
                >
                  {editingGiving ? 'Save Account' : 'Add Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};