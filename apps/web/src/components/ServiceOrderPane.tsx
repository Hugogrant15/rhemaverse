import React, { useState } from 'react';
import { ListOrdered, Play, CheckCircle2, ChevronRight, Plus, Clock, Music, Megaphone, BookOpen, Trash2, ArrowRight, ArrowLeft, Flame, Film } from 'lucide-react';
import { StudioState } from '../stores/studioStore';

interface ServiceItem {
  id: string;
  time: string;
  title: string;
  leader: string;
  category: 'prayer' | 'worship' | 'rhapsody' | 'video' | 'announcements' | 'sermon' | 'offering' | 'benediction';
  moduleTarget?: 'lyrics' | 'rhapsody' | 'media' | 'announcements' | 'bible' | 'sermon';
  notes?: string;
}

const DEFAULT_SERVICE_ORDER: ServiceItem[] = [
  {
    id: 'so-1',
    time: '09:00 AM',
    title: 'Opening Prayer & Faith Declarations',
    leader: 'Pastoral Team',
    category: 'prayer',
    notes: 'Praying for open hearts and receptive spirits'
  },
  {
    id: 'so-2',
    time: '09:15 AM',
    title: 'Praise & Worship Session',
    leader: 'LoveWorld Singers Choir',
    category: 'worship',
    moduleTarget: 'lyrics',
    notes: 'Songs: "Excess Love", "Way Maker", "You Do Mighty Things"'
  },
  {
    id: 'so-3',
    time: '09:40 AM',
    title: 'Welcome & Church Announcements',
    leader: 'Media & Protocol Ministry',
    category: 'announcements',
    moduleTarget: 'announcements',
    notes: 'Foundation School, Cell Outreach, Midweek Communion'
  },
  {
    id: 'so-3b',
    time: '09:48 AM',
    title: 'Church Promos & Video Broadcast',
    leader: 'Media Production Team',
    category: 'video',
    moduleTarget: 'media',
    notes: 'Playing upcoming program promos and conference teasers on the main auditorium screen'
  },
  {
    id: 'so-3c',
    time: '09:52 AM',
    title: 'Rhapsody of Realities Reading & Proclamation',
    leader: 'Devotional Reader / Pastor',
    category: 'rhapsody',
    moduleTarget: 'rhapsody',
    notes: 'Reading daily Rhapsody article and reciting the Confession / Prayer together in unison'
  },
  {
    id: 'so-4',
    time: '10:00 AM',
    title: "Pastor's Sermon & Word Exhortation",
    leader: 'Senior Pastor',
    category: 'sermon',
    moduleTarget: 'sermon',
    notes: 'Topic: The Spirit of Wisdom & Revelation (Eph 1:17)'
  },
  {
    id: 'so-5',
    time: '10:45 AM',
    title: 'Tithe, Partnership & Worship Offering',
    leader: 'Deaconry Board',
    category: 'offering',
    notes: 'Scripture: 2 Corinthians 9:6-8'
  },
  {
    id: 'so-6',
    time: '11:00 AM',
    title: 'Benediction & Pastoral Blessing',
    leader: 'Senior Pastor',
    category: 'benediction',
    notes: 'Grace and Peace declarations'
  }
];

interface ServiceOrderPaneProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
  onNavigateModule: (mod: 'sermon' | 'lyrics' | 'rhapsody' | 'media' | 'announcements' | 'bible' | 'service') => void;
}

export const ServiceOrderPane: React.FC<ServiceOrderPaneProps> = ({
  state,
  updateState,
  onNavigateModule
}) => {
  const [items, setItems] = useState<ServiceItem[]>(() => {
    try {
      const saved = localStorage.getItem('rhemaverse_service_order');
      return saved ? JSON.parse(saved) : DEFAULT_SERVICE_ORDER;
    } catch {
      return DEFAULT_SERVICE_ORDER;
    }
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newLeader, setNewLeader] = useState('');
  const [newCategory, setNewCategory] = useState<ServiceItem['category']>('prayer');

  const currentItem = items[currentIndex] || items[0];

  const handleNext = () => {
    if (currentIndex < items.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newItem: ServiceItem = {
      id: `so-${Date.now()}`,
      time: newTime || '10:00 AM',
      title: newTitle,
      leader: newLeader || 'Ministry Leader',
      category: newCategory,
      moduleTarget: newCategory === 'worship' ? 'lyrics' : newCategory === 'announcements' ? 'announcements' : 'sermon'
    };

    const updated = [...items, newItem];
    setItems(updated);
    try {
      localStorage.setItem('rhemaverse_service_order', JSON.stringify(updated));
    } catch {}

    setNewTitle('');
    setNewTime('');
    setNewLeader('');
    setShowAddModal(false);
  };

  const handleDeleteItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = items.filter((it) => it.id !== id);
    setItems(updated);
    try {
      localStorage.setItem('rhemaverse_service_order', JSON.stringify(updated));
    } catch {}
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-[#f5f3ee] dark:bg-[#0c0e14] select-none text-[#141926] dark:text-slate-100">
      {/* Column 1: Run of Show Checklist List */}
      <div className="w-96 border-r border-stone-200/90 dark:border-slate-800 flex flex-col bg-[#fbfaf7] dark:bg-[#090b10] shrink-0">
        <div className="h-14 px-4 border-b border-stone-200/90 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center font-bold">
              <ListOrdered className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Service Order of Service
              </h2>
              <p className="text-[10px] text-slate-500 font-medium">{state.serviceName || 'Sunday Morning'}</p>
            </div>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition shadow"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Item</span>
          </button>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {items.map((item, idx) => {
            const isCurrent = idx === currentIndex;
            const isDone = idx < currentIndex;

            return (
              <div
                key={item.id}
                onClick={() => setCurrentIndex(idx)}
                className={`p-3 rounded-xl border cursor-pointer transition relative group ${
                  isCurrent
                    ? 'bg-amber-500/15 border-amber-500/60 shadow-md ring-1 ring-amber-500/25'
                    : isDone
                    ? 'bg-slate-100/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/80 opacity-70'
                    : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] font-bold text-slate-400">#{idx + 1}</span>
                    <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {item.time}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isCurrent ? (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-black uppercase tracking-wider animate-pulse">
                        ● CURRENT
                      </span>
                    ) : isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    ) : null}

                    <button
                      onClick={(e) => handleDeleteItem(item.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-rose-500 transition"
                      title="Remove from Order"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-1">{item.title}</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">{item.leader}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Column 2: Current Item Controller & Quick Launch */}
      <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/50 dark:bg-[#0e111a]">
        {/* Stepper Toolbar */}
        <div className="h-14 px-6 border-b border-slate-300 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-[#121520] shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold disabled:opacity-40 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous Step</span>
            </button>

            <button
              onClick={handleNext}
              disabled={currentIndex === items.length - 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold disabled:opacity-40 transition"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="text-xs font-mono text-slate-500">
            Item {currentIndex + 1} of {items.length}
          </div>
        </div>

        {/* Current Item Focus Card */}
        <div className="flex-1 p-8 flex flex-col justify-center max-w-3xl mx-auto w-full space-y-6">
          <div className="p-8 rounded-2xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-mono text-xs font-bold border border-amber-500/30">
                SCHEDULED FOR {currentItem.time}
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Category: {currentItem.category}
              </span>
            </div>

            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                {currentItem.title}
              </h1>
              <p className="text-sm font-semibold text-amber-600 dark:text-amber-400 mt-1">
                Led by: {currentItem.leader}
              </p>
            </div>

            {currentItem.notes && (
              <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
                <span className="font-bold block text-slate-900 dark:text-slate-100 mb-1">Session Notes:</span>
                {currentItem.notes}
              </div>
            )}

            {/* Quick Action Button to Launch Dedicated Studio */}
            <div className="flex items-center gap-3 pt-2">
              {currentItem.moduleTarget && (
                <button
                  onClick={() => onNavigateModule(currentItem.moduleTarget!)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-md"
                >
                  {currentItem.moduleTarget === 'lyrics' && <Music className="w-4 h-4" />}
                  {currentItem.moduleTarget === 'rhapsody' && <Flame className="w-4 h-4" />}
                  {currentItem.moduleTarget === 'media' && <Film className="w-4 h-4" />}
                  {currentItem.moduleTarget === 'announcements' && <Megaphone className="w-4 h-4" />}
                  {currentItem.moduleTarget === 'sermon' && <BookOpen className="w-4 h-4" />}
                  <span>
                    Jump to {
                      currentItem.moduleTarget === 'lyrics' ? 'Worship Studio' :
                      currentItem.moduleTarget === 'rhapsody' ? 'Rhapsody Devotional' :
                      currentItem.moduleTarget === 'media' ? 'Church Video Media' :
                      currentItem.moduleTarget === 'announcements' ? 'Announcements' : 'Voice AI Sermon'
                    }
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={handleNext}
                className="px-5 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition"
              >
                Complete & Advance
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* [+ Add Item] Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAddItem} className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Add Service Run-of-Show Item</h3>

            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Time (e.g. 10:15 AM)</label>
              <input
                type="text"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                placeholder="10:15 AM"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg p-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Title *</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Special Testimony, Choir Ministration..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg p-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Leader / Speaker</label>
              <input
                type="text"
                value={newLeader}
                onChange={(e) => setNewLeader(e.target.value)}
                placeholder="e.g. Pastor, Choir, Deacon..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg p-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg p-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              >
                <option value="prayer">Prayer</option>
                <option value="worship">Worship & Praise</option>
                <option value="rhapsody">Rhapsody of Realities Reading</option>
                <option value="video">Church Promo / Video Broadcast</option>
                <option value="announcements">Announcements</option>
                <option value="sermon">Sermon</option>
                <option value="offering">Tithes & Offering</option>
                <option value="benediction">Benediction</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow"
              >
                Add to Schedule
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
