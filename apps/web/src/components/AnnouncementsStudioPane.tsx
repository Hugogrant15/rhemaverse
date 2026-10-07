import React, { useState, useEffect, useRef } from 'react';
import { 
  Megaphone, Plus, Search, Play, ArrowRight, ArrowLeft, RotateCw, 
  CreditCard, X, Trash2, Edit3, Copy, Check
} from 'lucide-react';
import { SAMPLE_ANNOUNCEMENTS, AnnouncementItem } from '../data/sampleAnnouncements';
import { GivingAccount } from '../data/sampleData';
import { StudioState, DEFAULT_GIVING_ACCOUNTS } from '../stores/studioStore';
import { LoveWorldRibbon } from './LoveWorldRibbon';
import { confirmDestructiveAction, confirmSaveAction, showSuccessToast } from '../utils/alerts';

interface AnnouncementsStudioPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

const STORAGE_KEY_ANN = 'rhemaverse_custom_announcements';
const STORAGE_KEY_GIVING = 'rhemaverse_custom_giving_accounts';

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
          if (a.id === 'ann-1' && a.dateTime?.includes('Wednesday · 6:00 PM')) {
            return { ...a, dateTime: 'WEDNESDAY 26TH OCTOBER 2026, 6:00PM (GMT+1)' };
          }
          return a;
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
      if (saved) return JSON.parse(saved);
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
  const loopTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Announcement Modal State (Every field optional)
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [editingAnn, setEditingAnn] = useState<AnnouncementItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formDateTime, setFormDateTime] = useState('');
  const [formVenue, setFormVenue] = useState('');
  const [formDetails, setFormDetails] = useState('');
  const [formCta, setFormCta] = useState('');

  // Giving Account Modal State (ONLY Purpose, Bank Name, Account Number, Account Name + Optional 2nd Account)
  const [showGivingModal, setShowGivingModal] = useState(false);
  const [editingGiving, setEditingGiving] = useState<GivingAccount | null>(null);
  const [givingPurpose, setGivingPurpose] = useState('');
  const [givingBank, setGivingBank] = useState('');
  const [givingAccountNum, setGivingAccountNum] = useState('');
  const [givingAccountName, setGivingAccountName] = useState('');
  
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
    updateState({
      activeVerse: {
        id: `announcement-${ann.id}`,
        book: 'ANNOUNCEMENTS',
        chapter: 1,
        verse: 1,
        translation: 'ANNOUNCEMENT',
        confidence: 100,
        text: ann.title || ann.subtitle || (ann.details && ann.details[0]) || 'CHURCH ANNOUNCEMENT',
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
    const summaryText = giving.bankName2 && giving.accountNumber2
      ? `${giving.purpose} · ${giving.bankName}: ${giving.accountNumber} | ${giving.bankName2}: ${giving.accountNumber2}`
      : `${giving.purpose} · ${giving.bankName}: ${giving.accountNumber} (${giving.accountName})`;

    updateState({
      activeVerse: {
        id: `giving-${giving.id}`,
        book: 'CHURCH GIVING',
        chapter: 1,
        verse: 1,
        translation: 'GIVING',
        confidence: 100,
        text: summaryText,
        isGiving: true,
        givingAccount: giving
      },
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
      setFormTitle(item.title || '');
      setFormSubtitle(item.subtitle || '');
      setFormDateTime(item.dateTime || '');
      setFormVenue(item.venue || '');
      setFormDetails(item.details ? item.details.join('\n') : '');
      setFormCta(item.ctaOrContact || '');
    } else {
      setEditingAnn(null);
      setFormTitle('');
      setFormSubtitle('');
      setFormDateTime('');
      setFormVenue('');
      setFormDetails('');
      setFormCta('');
    }
    setShowAnnModal(true);
  };

  const handleSaveAnnModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const detailsArray = formDetails
      .split('\n')
      .map(d => d.trim())
      .filter(Boolean);

    const finalTitle = formTitle.trim() || formSubtitle.trim() || detailsArray[0] || 'CHURCH ANNOUNCEMENT';

    if (editingAnn) {
      // Reconfirmation via SweetAlert2
      const confirmed = await confirmSaveAction({
        title: 'Save Announcement Changes?',
        text: `Do you want to save the updates to "${finalTitle}"? If currently live on air, it will immediately reflect on all broadcast screens.`,
        confirmButtonText: 'Yes, Save Changes',
        cancelButtonText: 'Cancel'
      });
      if (!confirmed) return;

      const updatedAnnItem: AnnouncementItem = {
        ...editingAnn,
        title: finalTitle,
        subtitle: formSubtitle.trim() || undefined,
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
        updateState({
          activeVerse: {
            ...state.activeVerse,
            text: updatedAnnItem.title || updatedAnnItem.subtitle || (updatedAnnItem.details && updatedAnnItem.details[0]) || 'CHURCH ANNOUNCEMENT',
            announcement: updatedAnnItem
          }
        });
      }

      showSuccessToast('Announcement changes saved!');
    } else {
      const newAnn: AnnouncementItem = {
        id: `ann-${Date.now()}`,
        title: finalTitle,
        subtitle: formSubtitle.trim() || undefined,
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

  // --- Giving Modal Handlers (ONLY Purpose, Bank Name, Account Number, Account Name) ---
  const openGivingModal = (acc?: GivingAccount) => {
    if (acc) {
      setEditingGiving(acc);
      setGivingPurpose(acc.purpose || '');
      setGivingBank(acc.bankName || '');
      setGivingAccountNum(acc.accountNumber || '');
      setGivingAccountName(acc.accountName || '');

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
      setGivingPurpose('Tithes & General Offerings');
      setGivingBank('Zenith Bank');
      setGivingAccountNum('');
      setGivingAccountName('Rhema Global Church');
      setHasSecondAccount(false);
      setGivingBank2('');
      setGivingAccountNum2('');
      setGivingAccountName2('');
    }
    setShowGivingModal(true);
  };

  const handleSaveGivingModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!givingAccountNum.trim()) return;

    const bankName2 = hasSecondAccount && givingBank2.trim() ? givingBank2.trim() : undefined;
    const accountNumber2 = hasSecondAccount && givingAccountNum2.trim() ? givingAccountNum2.trim() : undefined;
    const accountName2 = hasSecondAccount && givingAccountName2.trim() ? givingAccountName2.trim() : undefined;

    if (editingGiving) {
      const confirmed = await confirmSaveAction({
        title: 'Save Giving Account Changes?',
        text: 'Do you want to save the updates to this church giving account?',
        confirmButtonText: 'Yes, Save Changes',
        cancelButtonText: 'Cancel'
      });
      if (!confirmed) return;

      const updatedGivingItem: GivingAccount = {
        ...editingGiving,
        purpose: givingPurpose.trim() || 'Tithes & Offerings',
        bankName: givingBank.trim() || 'Church Bank',
        accountNumber: givingAccountNum.trim(),
        accountName: givingAccountName.trim() || 'Church Account',
        bankName2,
        accountNumber2,
        accountName2
      };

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
            text: `${updatedGivingItem.purpose} · ${updatedGivingItem.bankName}: ${updatedGivingItem.accountNumber}`,
            givingAccount: updatedGivingItem
          }
        });
      }

      showSuccessToast('Giving account updated!');
    } else {
      const newAcc: GivingAccount = {
        id: `give-${Date.now()}`,
        purpose: givingPurpose.trim() || 'Tithes & Offerings',
        bankName: givingBank.trim() || 'Church Bank',
        accountNumber: givingAccountNum.trim(),
        accountName: givingAccountName.trim() || 'Church Account',
        bankName2,
        accountNumber2,
        accountName2
      };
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
      g.purpose.toLowerCase().includes(q) ||
      g.bankName.toLowerCase().includes(q) ||
      g.accountNumber.includes(q) ||
      g.accountName.toLowerCase().includes(q) ||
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

                    {/* Clean text lines: Title, Date, Venue */}
                    <h3 className="text-xs font-bold text-slate-100 mt-1 line-clamp-1">
                      {ann.title || ann.subtitle || 'Church Announcement'}
                    </h3>

                    {ann.dateTime && (
                      <p className="text-[10px] text-amber-300 font-medium mt-0.5 truncate">
                        {ann.dateTime}
                      </p>
                    )}

                    {ann.venue && (
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">
                        {ann.venue}
                      </p>
                    )}

                    <div className="mt-1.5 pt-1.5 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                      <span>{(ann.details || []).length} points</span>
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
                    {/* Line 1: Purpose */}
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="text-xs font-bold text-amber-300 uppercase tracking-wide truncate">
                        {acc.purpose}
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

                    {/* Account 1 Lines: Bank, Number, Name */}
                    <div className="space-y-0.5 pt-0.5">
                      <p className="text-[11px] font-semibold text-slate-200">{acc.bankName}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-mono font-black text-white tracking-wider">
                          {acc.accountNumber}
                        </span>
                        <button
                          onClick={(e) => handleCopyAccount(acc.accountNumber, `${acc.id}-1`, e)}
                          title="Copy account number"
                          className="text-slate-400 hover:text-white p-0.5 transition"
                        >
                          {copiedId === `${acc.id}-1` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">{acc.accountName}</p>
                    </div>

                    {/* Account 2 Lines (if present) */}
                    {acc.bankName2 && acc.accountNumber2 && (
                      <div className="space-y-0.5 pt-2 mt-1.5 border-t border-slate-800/50">
                        <p className="text-[11px] font-semibold text-slate-200">{acc.bankName2}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-mono font-black text-white tracking-wider">
                            {acc.accountNumber2}
                          </span>
                          <button
                            onClick={(e) => handleCopyAccount(acc.accountNumber2!, `${acc.id}-2`, e)}
                            title="Copy account number 2"
                            className="text-slate-400 hover:text-white p-0.5 transition"
                          >
                            {copiedId === `${acc.id}-2` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate">{acc.accountName2}</p>
                      </div>
                    )}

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
            /* ANNOUNCEMENT PREVIEW (LINE AFTER LINE, ALL CAPS & BOLD) */
            <div className="w-full max-w-2xl space-y-4 py-2">
              <div className="space-y-3 p-6 rounded-xl bg-slate-950 border border-slate-800 text-left">
                {/* Line 1: Title with Quick Edit and Delete Actions */}
                <div className="flex items-start justify-between gap-3">
                  {selectedAnnouncement.title && (
                    <h1 className="text-2xl md:text-3xl font-black text-white uppercase tracking-wide">
                      {selectedAnnouncement.title}
                    </h1>
                  )}
                  <div className="flex items-center gap-1.5 shrink-0 pt-1">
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

                {/* Line 2: Subtitle / Theme */}
                {selectedAnnouncement.subtitle && (
                  <p className="text-sm font-black uppercase tracking-wider text-amber-300">
                    {selectedAnnouncement.subtitle}
                  </p>
                )}

                {/* Line 3: Date & Time */}
                {selectedAnnouncement.dateTime && (
                  <p className="text-sm font-black uppercase tracking-wider text-slate-100">
                    {selectedAnnouncement.dateTime}
                  </p>
                )}

                {/* Line 4: Venue */}
                {selectedAnnouncement.venue && (
                  <p className="text-sm font-black uppercase tracking-wider text-slate-200">
                    {selectedAnnouncement.venue}
                  </p>
                )}

                {/* Line 5: Bullet Points */}
                {selectedAnnouncement.details && selectedAnnouncement.details.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    {selectedAnnouncement.details.map((point, i) => (
                      <p key={i} className="text-sm text-slate-100 font-black uppercase tracking-wide leading-relaxed">
                        • {point}
                      </p>
                    ))}
                  </div>
                )}

                {/* Line 6: Footer CTA */}
                {selectedAnnouncement.ctaOrContact && (
                  <p className="text-xs text-amber-400 font-black uppercase tracking-wider pt-2 border-t border-slate-800">
                    {selectedAnnouncement.ctaOrContact}
                  </p>
                )}
              </div>

              {/* Lower-Third Ribbon Live Preview Simulator */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Broadcast Camera Lower-Third Preview ({state.ribbonHeight || '30%'}):
                </span>
                <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#090a10]">
                  <LoveWorldRibbon
                    verse={{
                      id: `preview-${selectedAnnouncement.id}`,
                      book: 'ANNOUNCEMENTS',
                      chapter: 1,
                      verse: 1,
                      translation: 'ANNOUNCEMENT',
                      confidence: 100,
                      text: selectedAnnouncement.title || selectedAnnouncement.subtitle || (selectedAnnouncement.details && selectedAnnouncement.details[0]) || 'CHURCH ANNOUNCEMENT',
                      isAnnouncement: true,
                      announcement: selectedAnnouncement
                    }}
                    isCompact={true}
                    template={state.activeTemplate}
                    ribbonHeight={state.ribbonHeight}
                  />
                </div>
              </div>
            </div>
          ) : deckTab === 'giving' && selectedGiving ? (
            /* CHURCH GIVING ACCOUNT PREVIEW (LINE AFTER LINE, ALL CAPS & BOLD) */
            <div className="w-full max-w-2xl space-y-4 py-2">
              <div className="space-y-4 p-6 rounded-xl bg-slate-950 border border-slate-800 text-center">
                {/* Line 1: Purpose */}
                {selectedGiving.purpose && (
                  <h1 className="text-xl md:text-2xl font-black uppercase tracking-wider text-amber-300">
                    {selectedGiving.purpose}
                  </h1>
                )}

                {selectedGiving.bankName2 && selectedGiving.accountNumber2 ? (
                  /* 2 Accounts Display */
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="space-y-1.5 text-center">
                      <p className="text-base font-black uppercase tracking-wider text-slate-100">{selectedGiving.bankName}</p>
                      <p className="text-3xl font-mono font-black text-white tracking-widest">{selectedGiving.accountNumber}</p>
                      <p className="text-xs font-black uppercase tracking-wider text-slate-200">{selectedGiving.accountName}</p>
                    </div>

                    <div className="space-y-1.5 text-center">
                      <p className="text-base font-black uppercase tracking-wider text-slate-100">{selectedGiving.bankName2}</p>
                      <p className="text-3xl font-mono font-black text-white tracking-widest">{selectedGiving.accountNumber2}</p>
                      <p className="text-xs font-black uppercase tracking-wider text-slate-200">{selectedGiving.accountName2}</p>
                    </div>
                  </div>
                ) : (
                  /* 1 Account Display Line After Line */
                  <div className="space-y-1.5 pt-1">
                    <p className="text-lg font-black uppercase tracking-wider text-slate-100">{selectedGiving.bankName}</p>
                    <p className="text-4xl font-mono font-black text-white tracking-widest">{selectedGiving.accountNumber}</p>
                    <p className="text-sm font-black uppercase tracking-wider text-slate-200">{selectedGiving.accountName}</p>
                  </div>
                )}
              </div>

              {/* Lower-Third Ribbon Live Preview Simulator for Giving Account */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Broadcast Camera Lower-Third Giving Ribbon ({state.ribbonHeight || '30%'}):
                </span>
                <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#090a10]">
                  <LoveWorldRibbon
                    verse={{
                      id: `preview-giving-${selectedGiving.id}`,
                      book: 'GIVING',
                      chapter: 1,
                      verse: 1,
                      translation: 'GIVING',
                      confidence: 100,
                      text: `${selectedGiving.purpose} · ${selectedGiving.bankName}: ${selectedGiving.accountNumber}`,
                      isGiving: true,
                      givingAccount: selectedGiving
                    }}
                    isCompact={true}
                    template={state.activeTemplate}
                    ribbonHeight={state.ribbonHeight}
                  />
                </div>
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
                <label className="text-slate-300 font-bold block mb-1">Headline / Title (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. MIDWEEK COMMUNION SERVICE"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold focus:outline-none focus:border-amber-500 uppercase"
                />
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">Theme / Subtitle (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Word, Fellowship & Sacred Communion"
                  value={formSubtitle}
                  onChange={(e) => setFormSubtitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Date & Time (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Wednesday · 6:00 PM"
                    value={formDateTime}
                    onChange={(e) => setFormDateTime(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Venue (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Main Auditorium"
                    value={formVenue}
                    onChange={(e) => setFormVenue(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">
                  Bullet Points (One per line, Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Communion elements will be served&#10;Special prayer session with Pastor&#10;Church buses available"
                  value={formDetails}
                  onChange={(e) => setFormDetails(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500 font-sans"
                />
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">Footer / Contact (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Invite your family and colleagues"
                  value={formCta}
                  onChange={(e) => setFormCta(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
                />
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

      {/* MODAL 2: ADD / EDIT CHURCH GIVING ACCOUNT (ONLY PURPOSE, BANK NAME, ACCOUNT NUMBER, ACCOUNT NAME) */}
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
              {/* 1. Purpose */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">Purpose</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tithes & General Offerings"
                  value={givingPurpose}
                  onChange={(e) => setGivingPurpose(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-semibold focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* ACCOUNT 1 */}
              <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Account Details
                </div>

                {/* 2. Bank Name */}
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Bank Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Zenith Bank"
                    value={givingBank}
                    onChange={(e) => setGivingBank(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* 3. Account Number */}
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Account Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1012345678"
                    value={givingAccountNum}
                    onChange={(e) => setGivingAccountNum(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-base font-black tracking-widest focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* 4. Account Name */}
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Account Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rhema Global Church"
                    value={givingAccountName}
                    onChange={(e) => setGivingAccountName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-semibold focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* TOGGLE FOR SECOND ACCOUNT */}
              <div className="pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-bold select-none">
                  <input
                    type="checkbox"
                    checked={hasSecondAccount}
                    onChange={(e) => setHasSecondAccount(e.target.checked)}
                    className="rounded text-emerald-500 focus:ring-emerald-500"
                  />
                  <span>Display 2 Account Numbers</span>
                </label>

                {hasSecondAccount && (
                  <div className="p-3 mt-2 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2.5">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Second Account Details
                    </div>

                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Second Bank Name</label>
                      <input
                        type="text"
                        required={hasSecondAccount}
                        placeholder="e.g. Access Bank / GTBank"
                        value={givingBank2}
                        onChange={(e) => setGivingBank2(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Second Account Number</label>
                      <input
                        type="text"
                        required={hasSecondAccount}
                        placeholder="e.g. 0098765432"
                        value={givingAccountNum2}
                        onChange={(e) => setGivingAccountNum2(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-base font-black tracking-widest focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Second Account Name</label>
                      <input
                        type="text"
                        required={hasSecondAccount}
                        placeholder="e.g. Rhema Global Church"
                        value={givingAccountName2}
                        onChange={(e) => setGivingAccountName2(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-semibold focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                )}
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