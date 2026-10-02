import React, { useState, useEffect, useRef } from 'react';
import { 
  Megaphone, Plus, Search, Play, ArrowRight, ArrowLeft, RotateCw, 
  Calendar, MapPin, Building, CreditCard, Check, X, Sparkles, AlertCircle, Trash2, Edit3
} from 'lucide-react';
import { SAMPLE_ANNOUNCEMENTS, AnnouncementItem } from '../data/sampleAnnouncements';
import { StudioState } from '../stores/studioStore';
import { LoveWorldRibbon } from './LoveWorldRibbon';

interface AnnouncementsStudioPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

const STORAGE_KEY = 'rhemaverse_custom_announcements';

export const AnnouncementsStudioPane: React.FC<AnnouncementsStudioPaneProps> = ({ state, updateState }) => {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error(e);
    }
    return SAMPLE_ANNOUNCEMENTS;
  });

  const [selectedId, setSelectedId] = useState<string>(SAMPLE_ANNOUNCEMENTS[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  
  // Auto-carousel timer
  const [isAutoLooping, setIsAutoLooping] = useState(false);
  const [loopIntervalSec, setLoopIntervalSec] = useState<number>(8);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const loopTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<AnnouncementItem | null>(null);

  // Form Fields
  const [formCategory, setFormCategory] = useState<AnnouncementItem['category']>('SERVICE');
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formDateTime, setFormDateTime] = useState('');
  const [formVenue, setFormVenue] = useState('');
  const [formDetails, setFormDetails] = useState('');
  const [formCta, setFormCta] = useState('');
  const [formHasGiving, setFormHasGiving] = useState(false);
  const [formBankName, setFormBankName] = useState('');
  const [formAccountNum, setFormAccountNum] = useState('');
  const [formAccountName, setFormAccountName] = useState('');

  const selectedAnnouncement = announcements.find((a) => a.id === selectedId) || announcements[0];

  const filteredAnnouncements = announcements.filter((a) => {
    const matchesSearch = 
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.details.some(d => d.toLowerCase().includes(searchQuery.toLowerCase())) ||
      a.venue.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || a.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Save to localStorage when announcements change
  const saveAnnouncements = (newItems: AnnouncementItem[]) => {
    setAnnouncements(newItems);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newItems));
    } catch (err) {
      console.error('Failed to save announcements', err);
    }
  };

  // Push an announcement to live broadcast
  const handlePushLive = (ann: AnnouncementItem) => {
    setSelectedId(ann.id);

    // Map announcement into unified VerseItem shape for synchronized broadcast output
    updateState({
      activeVerse: {
        id: `announcement-${ann.id}`,
        book: ann.category,
        chapter: 1,
        verse: 1,
        translation: 'ANNOUNCEMENT',
        confidence: 100,
        text: ann.title,
        isAnnouncement: true,
        announcement: ann
      },
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
  };

  // Step to Next Announcement
  const handleNext = () => {
    const currentIndex = announcements.findIndex((a) => a.id === selectedId);
    if (currentIndex < announcements.length - 1) {
      const nextAnn = announcements[currentIndex + 1];
      setSelectedId(nextAnn.id);
      if (state.isOnAir && state.activeVerse?.isAnnouncement) {
        handlePushLive(nextAnn);
      }
    } else if (isAutoLooping && announcements.length > 0) {
      // Loop back to start in carousel mode
      const firstAnn = announcements[0];
      setSelectedId(firstAnn.id);
      handlePushLive(firstAnn);
    }
  };

  // Step to Previous Announcement
  const handlePrev = () => {
    const currentIndex = announcements.findIndex((a) => a.id === selectedId);
    if (currentIndex > 0) {
      const prevAnn = announcements[currentIndex - 1];
      setSelectedId(prevAnn.id);
      if (state.isOnAir && state.activeVerse?.isAnnouncement) {
        handlePushLive(prevAnn);
      }
    }
  };

  // Keyboard navigation inside announcements module
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if typing in an input
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (selectedAnnouncement) {
          handlePushLive(selectedAnnouncement);
        }
      } else if (e.code === 'ArrowRight' || e.code === 'ArrowDown') {
        e.preventDefault();
        handleNext();
      } else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') {
        e.preventDefault();
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, announcements, state.isOnAir]);

  // Auto-play Carousel Loop logic
  useEffect(() => {
    if (!isAutoLooping || announcements.length <= 1) {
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
        handleNext();
      }
    }, stepMs);

    return () => {
      if (loopTimerRef.current) clearInterval(loopTimerRef.current);
    };
  }, [isAutoLooping, selectedId, loopIntervalSec, announcements]);

  // Open Add/Edit Modal
  const openAddModal = (itemToEdit?: AnnouncementItem) => {
    if (itemToEdit) {
      setEditingItem(itemToEdit);
      setFormCategory(itemToEdit.category);
      setFormTitle(itemToEdit.title);
      setFormSubtitle(itemToEdit.subtitle || '');
      setFormDateTime(itemToEdit.dateTime);
      setFormVenue(itemToEdit.venue);
      setFormDetails(itemToEdit.details.join('\n'));
      setFormCta(itemToEdit.ctaOrContact || '');
      if (itemToEdit.givingDetails && itemToEdit.givingDetails.length > 0) {
        setFormHasGiving(true);
        setFormBankName(itemToEdit.givingDetails[0].bankName);
        setFormAccountNum(itemToEdit.givingDetails[0].accountNumber);
        setFormAccountName(itemToEdit.givingDetails[0].accountName);
      } else {
        setFormHasGiving(false);
        setFormBankName('');
        setFormAccountNum('');
        setFormAccountName('');
      }
    } else {
      setEditingItem(null);
      setFormCategory('SERVICE');
      setFormTitle('');
      setFormSubtitle('');
      setFormDateTime('Wednesday · 6:00 PM');
      setFormVenue('Main Auditorium');
      setFormDetails('Special ministry of the Word\nCommunion elements will be served');
      setFormCta('Invite your family and friends');
      setFormHasGiving(false);
      setFormBankName('');
      setFormAccountNum('');
      setFormAccountName('');
    }
    setShowAddModal(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const detailsArray = formDetails
      .split('\n')
      .map(d => d.trim())
      .filter(Boolean);

    const givingDetails = formHasGiving && formBankName ? [
      {
        bankName: formBankName,
        accountNumber: formAccountNum,
        accountName: formAccountName,
        currency: 'NGN'
      }
    ] : undefined;

    if (editingItem) {
      const updated = announcements.map(a => {
        if (a.id === editingItem.id) {
          return {
            ...a,
            category: formCategory,
            title: formTitle.trim(),
            subtitle: formSubtitle.trim() || undefined,
            dateTime: formDateTime.trim(),
            venue: formVenue.trim(),
            details: detailsArray,
            ctaOrContact: formCta.trim() || undefined,
            givingDetails
          };
        }
        return a;
      });
      saveAnnouncements(updated);
    } else {
      const newAnn: AnnouncementItem = {
        id: `ann-${Date.now()}`,
        category: formCategory,
        title: formTitle.trim(),
        subtitle: formSubtitle.trim() || undefined,
        dateTime: formDateTime.trim(),
        venue: formVenue.trim(),
        details: detailsArray,
        ctaOrContact: formCta.trim() || undefined,
        givingDetails,
        active: true,
        order: announcements.length + 1
      };
      saveAnnouncements([...announcements, newAnn]);
      setSelectedId(newAnn.id);
    }

    setShowAddModal(false);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to remove this announcement?')) {
      const remaining = announcements.filter(a => a.id !== id);
      saveAnnouncements(remaining);
      if (selectedId === id && remaining.length > 0) {
        setSelectedId(remaining[0].id);
      }
    }
  };

  // Helper for category badge styling
  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'SERVICE':
        return 'bg-blue-500/20 text-blue-300 border-blue-400/30';
      case 'SPECIAL EVENT':
        return 'bg-purple-500/20 text-purple-300 border-purple-400/30';
      case 'PARTNERSHIP & GIVING':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30';
      case 'FOUNDATION SCHOOL':
        return 'bg-amber-500/20 text-amber-300 border-amber-400/30';
      case 'CELL MINISTRY':
        return 'bg-sky-500/20 text-sky-300 border-sky-400/30';
      default:
        return 'bg-slate-700/50 text-slate-300 border-slate-600';
    }
  };

  const isCurrentLive = (ann: AnnouncementItem) => {
    return state.isOnAir && 
           state.activeVerse?.isAnnouncement && 
           state.activeVerse?.announcement?.id === ann.id;
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-[#0c0e14] text-slate-100 select-none">
      {/* COLUMN 1: ANNOUNCEMENTS PLAYLIST DECK (Width 360px) */}
      <div className="w-[360px] border-r border-slate-800/80 flex flex-col bg-[#0f1118]">
        {/* Top Header */}
        <div className="p-3.5 border-b border-slate-800/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
                <Megaphone className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs font-bold text-slate-100 uppercase tracking-wider">Church Announcements</h2>
                <p className="text-[10px] text-slate-400">End-of-Service & Pre-Service Deck</p>
              </div>
            </div>

            <button
              onClick={() => openAddModal()}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition shadow-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search announcements, venues, dates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/60"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[10px] scrollbar-none">
            {['ALL', 'SERVICE', 'SPECIAL EVENT', 'PARTNERSHIP & GIVING', 'FOUNDATION SCHOOL', 'CELL MINISTRY'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2 py-0.5 rounded whitespace-nowrap font-medium transition ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Announcements List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {filteredAnnouncements.map((ann, idx) => {
            const isSelected = ann.id === selectedId;
            const live = isCurrentLive(ann);

            return (
              <div
                key={ann.id}
                onClick={() => setSelectedId(ann.id)}
                className={`p-3 rounded-xl border transition-all cursor-pointer relative group ${
                  live
                    ? 'bg-emerald-950/30 border-emerald-500/60 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-500/30'
                    : isSelected
                    ? 'bg-slate-800/90 border-amber-500/50 shadow-md'
                    : 'bg-slate-900/60 border-slate-800/70 hover:bg-slate-800/50 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-slate-500">#{idx + 1}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border uppercase tracking-wider ${getCategoryBadgeClass(ann.category)}`}>
                      {ann.category}
                    </span>
                  </div>

                  {live ? (
                    <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-black uppercase tracking-wider animate-pulse">
                      ● ON AIR
                    </span>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePushLive(ann);
                      }}
                      className="opacity-0 group-hover:opacity-100 flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>Push Live</span>
                    </button>
                  )}
                </div>

                <h3 className="text-xs font-bold text-slate-100 mt-1.5 line-clamp-1">
                  {ann.title}
                </h3>

                <p className="text-[11px] text-amber-400/90 font-medium mt-0.5">
                  {ann.dateTime}
                </p>

                <p className="text-[10px] text-slate-400 truncate mt-0.5">
                  {ann.venue}
                </p>

                {/* Edit / Delete actions on hover */}
                <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{ann.details.length} points</span>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openAddModal(ann);
                      }}
                      className="hover:text-amber-400 p-0.5"
                      title="Edit"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => handleDelete(ann.id, e)}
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
            <div className="text-center py-12 text-slate-500 text-xs">
              <Megaphone className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p>No announcements found</p>
            </div>
          )}
        </div>
      </div>

      {/* COLUMN 2: ACTIVE ANNOUNCEMENT STAGING & CAROUSEL CONTROLLER */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#0c0e14]">
        {/* Top Control Bar: Push Live, Carousel Auto-play, Steppers */}
        <div className="h-14 px-6 border-b border-slate-800/80 flex items-center justify-between bg-[#11141d]">
          {/* Left: Navigation Steppers & Push Live */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => selectedAnnouncement && handlePushLive(selectedAnnouncement)}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg font-bold text-xs transition shadow-xl ${
                isCurrentLive(selectedAnnouncement)
                  ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-400'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isCurrentLive(selectedAnnouncement) ? 'LIVE ON AIR (Space)' : 'PUSH LIVE (Spacebar)'}</span>
            </button>

            <div className="h-5 w-[1px] bg-slate-800" />

            <button
              onClick={handlePrev}
              title="Previous Announcement (←)"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-medium transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Prev (←)</span>
            </button>

            <button
              onClick={handleNext}
              title="Next Announcement (→)"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-medium transition"
            >
              <span>Next (→)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Right: Auto-Play Carousel Controls */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1">
              <button
                onClick={() => setIsAutoLooping(!isAutoLooping)}
                className={`flex items-center gap-1.5 text-xs font-bold transition ${
                  isAutoLooping ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <RotateCw className={`w-3.5 h-3.5 ${isAutoLooping ? 'animate-spin' : ''}`} />
                <span>{isAutoLooping ? 'Auto-Loop ACTIVE' : 'Auto-Loop: OFF'}</span>
              </button>

              <select
                value={loopIntervalSec}
                onChange={(e) => setLoopIntervalSec(Number(e.target.value))}
                disabled={isAutoLooping}
                className="bg-slate-800 text-[11px] text-slate-300 rounded px-1.5 py-0.5 border border-slate-700 focus:outline-none font-mono"
              >
                <option value={5}>5s</option>
                <option value={8}>8s</option>
                <option value={10}>10s</option>
                <option value={15}>15s</option>
                <option value={20}>20s</option>
              </select>
            </div>

            {/* Display Mode quick toggle */}
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
              <button
                onClick={() => updateState({ displayMode: 'lower-third' })}
                className={`px-2.5 py-1 rounded font-medium transition ${
                  state.displayMode === 'lower-third'
                    ? 'bg-purple-600 text-white font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Lower-Third
              </button>
              <button
                onClick={() => updateState({ displayMode: 'full' })}
                className={`px-2.5 py-1 rounded font-medium transition ${
                  state.displayMode === 'full'
                    ? 'bg-purple-600 text-white font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Full Screen
              </button>
            </div>
          </div>
        </div>

        {/* Carousel Loop Progress Bar */}
        {isAutoLooping && (
          <div className="h-1 w-full bg-slate-900">
            <div
              className="h-full bg-amber-400 transition-all duration-100 ease-linear shadow-[0_0_8px_rgba(251,191,36,0.6)]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        {/* Center Canvas: Realistic Staging Preview */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,#1a1429_0%,#090a0f_70%)]">
          {selectedAnnouncement ? (
            <div className="w-full max-w-4xl space-y-6">
              {/* Slide Presentation Card / Preview */}
              <div className="relative rounded-2xl overflow-hidden border border-amber-500/30 shadow-2xl p-8 bg-gradient-to-br from-[#2a0e36] via-[#1a0c2e] to-[#0d0718] text-white">
                {/* Golden ambient corner accents */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />

                {/* Top Badge: ONLY ANNOUNCEMENTS */}
                <div className="flex items-center justify-between relative z-10 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="px-4 py-1 rounded-full bg-amber-400/25 text-amber-300 border-2 border-amber-400/60 text-xs font-black tracking-widest uppercase shadow-md shadow-amber-500/20">
                      ANNOUNCEMENTS
                    </span>
                  </div>

                  <span className="text-xs font-mono text-slate-400">
                    Slide #{announcements.findIndex(a => a.id === selectedAnnouncement.id) + 1} of {announcements.length}
                  </span>
                </div>

                {/* Title */}
                <h1 className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-300 drop-shadow-md tracking-wide">
                  {selectedAnnouncement.title}
                </h1>

                {/* Date & Venue Pill */}
                <div className="flex flex-wrap items-center gap-3 my-4">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 backdrop-blur-sm border border-white/10 text-xs font-bold text-amber-200">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    <span>{selectedAnnouncement.dateTime}</span>
                  </div>

                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 backdrop-blur-sm border border-white/10 text-xs font-bold text-slate-200">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    <span>{selectedAnnouncement.venue}</span>
                  </div>
                </div>

                {/* Bullet Points */}
                <div className="space-y-2.5 my-5 relative z-10">
                  {selectedAnnouncement.details.map((point, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shrink-0 mt-0.5 text-amber-300 text-xs font-bold">
                        ✦
                      </div>
                      <p className="text-sm md:text-base text-slate-100 font-medium leading-relaxed">
                        {point}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Giving Bank Details (if present) */}
                {selectedAnnouncement.givingDetails && selectedAnnouncement.givingDetails.length > 0 && (
                  <div className="mt-5 p-4 rounded-xl bg-slate-950/80 border border-emerald-500/40 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                      <CreditCard className="w-4 h-4" />
                      <span>Electronic Giving / Account Details</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      {selectedAnnouncement.givingDetails.map((bank, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30">
                          <p className="text-xs font-bold text-emerald-300">{bank.bankName}</p>
                          <p className="text-lg font-mono font-black text-white tracking-widest my-0.5">{bank.accountNumber}</p>
                          <p className="text-[11px] text-slate-300 font-medium">{bank.accountName}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Call to action footer */}
                {selectedAnnouncement.ctaOrContact && (
                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="text-amber-300 font-bold">
                      {selectedAnnouncement.ctaOrContact}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      RhemaVerse Church Broadcast
                    </span>
                  </div>
                )}
              </div>

              {/* Lower-Third Ribbon Live Preview Simulator */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Broadcast Camera Lower-Third Preview:
                </span>
                <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#090a10] p-1">
                  <LoveWorldRibbon
                    verse={{
                      id: `preview-${selectedAnnouncement.id}`,
                      book: selectedAnnouncement.category,
                      chapter: 1,
                      verse: 1,
                      translation: 'ANNOUNCEMENT',
                      confidence: 100,
                      text: selectedAnnouncement.title,
                      isAnnouncement: true,
                      announcement: selectedAnnouncement
                    }}
                    isCompact={true}
                    template={state.activeTemplate}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center text-slate-500">
              <Megaphone className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p>Select an announcement to preview</p>
            </div>
          )}
        </div>
      </div>

      {/* ADD / EDIT ANNOUNCEMENT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold">
                <Megaphone className="w-5 h-5" />
                <span>{editingItem ? 'Edit Announcement' : 'Add New Church Announcement'}</span>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-3.5 text-xs">
              {/* Category */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">Category</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
                >
                  <option value="SERVICE">SERVICE (Communion, Sunday, Midweek)</option>
                  <option value="SPECIAL EVENT">SPECIAL EVENT (Conference, Prayer, Healing)</option>
                  <option value="PARTNERSHIP & GIVING">PARTNERSHIP & GIVING (Tithes, Offerings, Seeds)</option>
                  <option value="FOUNDATION SCHOOL">FOUNDATION SCHOOL</option>
                  <option value="CELL MINISTRY">CELL MINISTRY</option>
                  <option value="YOUTH">YOUTH & TEENS MINISTRY</option>
                  <option value="PRAYER">PRAYER NETWORK</option>
                </select>
              </div>

              {/* Title */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">Headline / Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MIDWEEK COMMUNION SERVICE"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold focus:outline-none focus:border-amber-500 uppercase"
                />
              </div>

              {/* Subtitle */}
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

              {/* DateTime & Venue */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Date & Time *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Wednesday · 6:00 PM"
                    value={formDateTime}
                    onChange={(e) => setFormDateTime(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Venue / Location *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Main Auditorium & Online"
                    value={formVenue}
                    onChange={(e) => setFormVenue(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Bullet Details */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">
                  Announcement Points (One per line) *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Communion elements will be served&#10;Special prayer with Pastor&#10;Buses available at designated points"
                  value={formDetails}
                  onChange={(e) => setFormDetails(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500 font-sans"
                />
              </div>

              {/* Call to action */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">Call to Action / Footer</label>
                <input
                  type="text"
                  placeholder="e.g. Come fasting from 6:00 AM · Invite your colleagues"
                  value={formCta}
                  onChange={(e) => setFormCta(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Bank Giving Details Toggle */}
              <div className="pt-2 border-t border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-bold">
                  <input
                    type="checkbox"
                    checked={formHasGiving}
                    onChange={(e) => setFormHasGiving(e.target.checked)}
                    className="rounded text-amber-500 focus:ring-amber-500"
                  />
                  <span>Include Church Bank / Giving Details</span>
                </label>

                {formHasGiving && (
                  <div className="grid grid-cols-3 gap-2 mt-2 p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Bank Name</label>
                      <input
                        type="text"
                        placeholder="Zenith Bank"
                        value={formBankName}
                        onChange={(e) => setFormBankName(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Account Number</label>
                      <input
                        type="text"
                        placeholder="1012345678"
                        value={formAccountNum}
                        onChange={(e) => setFormAccountNum(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Account Name</label>
                      <input
                        type="text"
                        placeholder="Christ Embassy Church"
                        value={formAccountName}
                        onChange={(e) => setFormAccountName(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition shadow-lg"
                >
                  {editingItem ? 'Save Changes' : 'Add to Deck'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};