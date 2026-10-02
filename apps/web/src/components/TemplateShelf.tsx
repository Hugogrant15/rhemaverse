import React, { useState } from 'react';
import { Search, Check, ChevronDown, ChevronUp, Clock, Play, Pause, RotateCcw, AlertTriangle, Send, History, Sparkles, X, Plus } from 'lucide-react';
import { SAMPLE_TEMPLATES, SlideTemplate, VerseItem } from '../data/sampleData';
import { StudioState } from '../stores/studioStore';

interface TemplateShelfProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

type ShelfTab = 'Templates' | 'Timer' | 'Stage Messages' | 'Quick Recall';

const CORE_TABS: ShelfTab[] = ['Templates', 'Timer', 'Stage Messages', 'Quick Recall'];

const TIMER_PRESETS = [
  { label: '5 Min (Pre-Service)', seconds: 300 },
  { label: '10 Min (Countdown)', seconds: 600 },
  { label: '30 Min (Sermon)', seconds: 1800 },
  { label: '45 Min (Sermon)', seconds: 2700 },
  { label: '60 Min (Service)', seconds: 3600 }
];

const STAGE_MESSAGE_PRESETS = [
  '5 Mins Left Pastor',
  'Wrap Up Pastor (Time)',
  'Baby #104 in Nursery',
  'Car Plate ABC-123 In Driveway',
  'Microphone 2 Battery Low',
  'Altar Call Ready'
];

export const TemplateShelf: React.FC<TemplateShelfProps> = ({ state, updateState }) => {
  const [activeTab, setActiveTab] = useState<ShelfTab>('Templates');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [customStageMsg, setCustomStageMsg] = useState('');

  const selectTemplate = (template: SlideTemplate) => {
    updateState({
      activeTemplate: template,
      displayMode: template.isLowerThird ? 'lower-third' : 'full',
      isTextCleared: false,
      isBlackout: false
    });
  };

  const filteredTemplates = SAMPLE_TEMPLATES.filter((tmpl) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return tmpl.name.toLowerCase().includes(q) || (tmpl.badge && tmpl.badge.toLowerCase().includes(q));
  });

  // Timer controls
  const handleSetTimer = (secs: number) => {
    updateState({ timerSeconds: secs, timerRunning: true });
  };

  const handleToggleTimer = () => {
    updateState({ timerRunning: !state.timerRunning });
  };

  const handleResetTimer = () => {
    updateState({ timerSeconds: 300, timerRunning: false });
  };

  const handleAddMinutes = (mins: number) => {
    updateState({ timerSeconds: state.timerSeconds + mins * 60 });
  };

  // Stage Prompter message controls
  const handleSendStageMessage = (msg: string) => {
    if (!msg.trim()) return;
    updateState({ stageMessage: msg.trim() });
    setCustomStageMsg('');
  };

  const handleClearStageMessage = () => {
    updateState({ stageMessage: null });
  };

  // Quick Recall push
  const handlePushRecallVerse = (verse: VerseItem) => {
    updateState({
      activeVerse: verse,
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
  };

  const timerMins = Math.floor(state.timerSeconds / 60);
  const timerSecs = state.timerSeconds % 60;
  const timeFormatted = `${timerMins.toString().padStart(2, '0')}:${timerSecs.toString().padStart(2, '0')}`;

  return (
    <div
      className={`bg-slate-100 dark:bg-[#0a0c10] border-t border-slate-300 dark:border-slate-800/80 flex flex-col select-none transition-all duration-300 shrink-0 ${
        isCollapsed ? 'h-9' : 'h-48'
      }`}
    >
      {/* Shelf Tab Bar */}
      <div className="h-9 px-4 border-b border-slate-300 dark:border-slate-800/80 flex items-center justify-between text-xs shrink-0 bg-slate-200/60 dark:bg-transparent">
        <div className="flex items-center gap-2">
          {CORE_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                  if (isCollapsed) setIsCollapsed(false);
                }}
                className={`px-3 py-1.5 text-xs whitespace-nowrap transition border-b-2 font-bold flex items-center gap-1.5 ${
                  isActive
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab === 'Templates' && <Sparkles className="w-3.5 h-3.5" />}
                {tab === 'Timer' && <Clock className="w-3.5 h-3.5" />}
                {tab === 'Stage Messages' && <AlertTriangle className="w-3.5 h-3.5" />}
                {tab === 'Quick Recall' && <History className="w-3.5 h-3.5" />}
                <span>{tab}</span>
                {tab === 'Quick Recall' && state.quickRecallList?.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-500 text-[10px] font-mono">
                    {state.quickRecallList.length}
                  </span>
                )}
                {tab === 'Stage Messages' && state.stageMessage && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {activeTab === 'Templates' && (
            <div className="relative hidden md:block">
              <Search className="w-3 h-3 text-slate-400 dark:text-slate-500 absolute left-2.5 top-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search templates (e.g. gold, royal, dark)..."
                className="w-56 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-md pl-7 pr-2 py-0.5 text-[11px] text-slate-800 dark:text-slate-300 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          )}

          {/* 1-Click Collapse / Expand Toggle */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 px-2 py-1 rounded bg-slate-200 dark:bg-slate-800/80 hover:bg-slate-300 dark:hover:bg-slate-700 transition"
            title={isCollapsed ? 'Expand Template Shelf' : 'Collapse Shelf'}
          >
            {isCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isCollapsed ? 'Expand Drawer' : 'Collapse'}</span>
          </button>
        </div>
      </div>

      {/* Expanded Drawer Content */}
      {!isCollapsed && (
        <div className="flex-1 overflow-hidden p-3 flex flex-col justify-center">
          {/* TAB 1: TEMPLATES */}
          {activeTab === 'Templates' && (
            <div className="flex-1 flex items-center gap-3.5 overflow-x-auto scrollbar-none py-1">
              {filteredTemplates.map((tmpl) => {
                const isSelected = state.activeTemplate.id === tmpl.id;
                return (
                  <div
                    key={tmpl.id}
                    onClick={() => selectTemplate(tmpl)}
                    className={`w-40 h-28 rounded-xl border cursor-pointer relative overflow-hidden flex flex-col justify-between p-2.5 transition-all duration-200 shrink-0 group ${
                      isSelected
                        ? 'border-amber-400 ring-2 ring-amber-400/50 shadow-xl shadow-amber-500/25 scale-[1.02]'
                        : 'border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 hover:scale-[1.01]'
                    }`}
                  >
                    {/* Backdrop Layer */}
                    {tmpl.backgroundImage ? (
                      <img
                        src={tmpl.backgroundImage}
                        alt={tmpl.name}
                        className="absolute inset-0 w-full h-full object-cover pointer-events-none group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{ background: tmpl.backgroundStyle }}
                      />
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 pointer-events-none" />

                    {/* Top Bar on Card */}
                    <div className="relative z-10 flex items-center justify-between">
                      {tmpl.badge && (
                        <span className="text-[8px] font-mono font-bold tracking-widest uppercase px-1.5 py-0.5 rounded bg-black/70 text-amber-300 border border-amber-400/40 backdrop-blur-sm">
                          {tmpl.badge}
                        </span>
                      )}

                      {isSelected && (
                        <div className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg font-black ml-auto">
                          <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                        </div>
                      )}
                    </div>

                    {/* Sample text preview */}
                    <div className="relative z-10 space-y-0.5 pointer-events-none my-auto">
                      <span className="text-[9px] font-black block tracking-wide drop-shadow" style={{ color: tmpl.accentColor }}>
                        John 3:16 — KJV
                      </span>
                      <p className="text-[8px] text-white/95 line-clamp-2 leading-tight font-medium">
                        For God so loved the world, that he gave his only begotten Son...
                      </p>
                    </div>

                    {/* Card Label */}
                    <div className="relative z-10 flex items-center justify-between pt-1">
                      <span className="text-[9px] font-bold text-slate-100 bg-slate-950/80 px-2 py-0.5 rounded-md backdrop-blur-md border border-white/10 shadow-sm truncate max-w-[120px]">
                        {tmpl.name}
                      </span>
                      {tmpl.isLowerThird && (
                        <span className="text-[7px] text-sky-300 bg-sky-950/80 px-1 py-0.5 rounded font-mono border border-sky-500/30">
                          L3
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: LIVE TIMER CONTROLLER */}
          {activeTab === 'Timer' && (
            <div className="flex-1 flex items-center justify-between gap-6 px-4">
              {/* Left: Active Timer Clock */}
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                  <Clock className="w-6 h-6 text-amber-500 animate-pulse" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                      Stage & Projector Countdown
                    </span>
                    <span className="text-3xl font-mono font-black text-amber-400 tracking-wider">
                      {timeFormatted}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleToggleTimer}
                    className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs shadow-md transition ${
                      state.timerRunning
                        ? 'bg-amber-600 hover:bg-amber-500 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {state.timerRunning ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    <span>{state.timerRunning ? 'Pause Timer' : 'Start Timer'}</span>
                  </button>

                  <button
                    onClick={handleResetTimer}
                    className="p-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
                    title="Reset to 5:00"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleAddMinutes(1)}
                    className="px-2.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-bold font-mono text-slate-700 dark:text-slate-300 transition"
                  >
                    +1 Min
                  </button>
                  <button
                    onClick={() => handleAddMinutes(5)}
                    className="px-2.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-bold font-mono text-slate-700 dark:text-slate-300 transition"
                  >
                    +5 Min
                  </button>
                </div>
              </div>

              {/* Right: Quick Timer Presets */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Instant Presets:
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {TIMER_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      onClick={() => handleSetTimer(p.seconds)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STAGE PROMPTER MESSAGES */}
          {activeTab === 'Stage Messages' && (
            <div className="flex-1 flex flex-col justify-center px-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span>Silent Stage Prompter Alerts (Broadcasted directly to Pastor's Monitor)</span>
                </div>

                {state.stageMessage && (
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-bold shadow-md">
                    <span>ACTIVE ON STAGE: "{state.stageMessage}"</span>
                    <button onClick={handleClearStageMessage} className="p-0.5 hover:bg-amber-600 rounded">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Presets Strip */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {STAGE_MESSAGE_PRESETS.map((msg) => (
                  <button
                    key={msg}
                    onClick={() => handleSendStageMessage(msg)}
                    className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-800 dark:text-slate-200 text-xs font-semibold whitespace-nowrap transition"
                  >
                    {msg}
                  </button>
                ))}
              </div>

              {/* Custom Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendStageMessage(customStageMsg);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={customStageMsg}
                  onChange={(e) => setCustomStageMsg(e.target.value)}
                  placeholder="Type custom silent alert to pastor (e.g. 'Visitor arriving in 2 minutes', 'Offering baskets ready')..."
                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  disabled={!customStageMsg.trim()}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs transition shadow"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send to Stage</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 4: QUICK RECALL HISTORY */}
          {activeTab === 'Quick Recall' && (
            <div className="flex-1 flex flex-col justify-center px-4 overflow-hidden">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-between">
                <span>Recent Scriptures & Slides Broadcasted Today</span>
                <span>Click any item to Push Back Live</span>
              </div>

              <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
                {state.quickRecallList?.length > 0 ? (
                  state.quickRecallList.map((verse, idx) => (
                    <div
                      key={`${verse.id}-${idx}`}
                      onClick={() => handlePushRecallVerse(verse)}
                      className="w-64 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:border-amber-500/60 cursor-pointer transition shrink-0 group shadow-sm hover:shadow-md"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-amber-500 transition">
                          {verse.book} {verse.chapter}:{verse.verse}
                        </span>
                        <span className="text-[9px] font-mono px-1 rounded bg-amber-500/20 text-amber-400">
                          {verse.translation}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed">
                        "{verse.text}"
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="text-slate-500 text-xs py-4">No recent scriptures yet in this session.</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};