import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Play, Pause, RotateCcw, AlertTriangle, Send, History, X, Plus, Tv, Layers, Target, SlidersVertical } from 'lucide-react';
import { AudioMixerPanel } from './AudioMixerPanel';
import { VerseItem } from '../data/sampleData';
import { StudioState } from '../stores/studioStore';
import { TargetGivingShelf } from './TargetGivingShelf';
import { DEFAULT_TIMER_TITLE, loadTimerTitlePresets, saveTimerTitlePresets } from '../utils/timerTitles';
import { freshRecall } from '../utils/quickRecall';

interface TemplateShelfProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

// In-service tools, one click away. (Slide looks moved to the Look picker under Program.)
type ShelfTab = 'Timer' | 'Stage Messages' | 'Target Giving' | 'Quick Recall' | 'Audio';

const CORE_TABS: ShelfTab[] = ['Timer', 'Stage Messages', 'Target Giving', 'Quick Recall', 'Audio'];
const OPEN_KEY = 'rv_tools_drawer'; // per-viewer convenience: which tool was left open

function loadOpenTab(): ShelfTab | null {
  try {
    const saved = localStorage.getItem(OPEN_KEY);
    return CORE_TABS.includes(saved as ShelfTab) ? (saved as ShelfTab) : null;
  } catch {
    return null;
  }
}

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
  const [openTab, setOpenTab] = useState<ShelfTab | null>(loadOpenTab);
  const activeTab: ShelfTab = openTab ?? 'Timer';
  const isCollapsed = openTab === null;
  const showTab = (tab: ShelfTab | null) => {
    setOpenTab(tab);
    try {
      if (tab) localStorage.setItem(OPEN_KEY, tab);
      else localStorage.removeItem(OPEN_KEY);
    } catch {}
  };
  const [customStageMsg, setCustomStageMsg] = useState('');
  const [customMinutes, setCustomMinutes] = useState('35');
  const [customPresets, setCustomPresets] = useState<Array<{ label: string; seconds: number }>>(() => {
    try {
      const saved = localStorage.getItem('rv_custom_timer_presets');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return TIMER_PRESETS;
  });

  // Timer controls
  const handleSetTimer = (secs: number) => {
    updateState({ timerSeconds: secs, timerRunning: true });
  };

  const handleAddCustomPreset = (e?: React.FormEvent) => {
    e?.preventDefault();
    const mins = parseInt(customMinutes, 10);
    if (isNaN(mins) || mins <= 0) return;
    const totalSecs = mins * 60;
    const newPreset = { label: `${mins} Min (Custom)`, seconds: totalSecs };
    setCustomPresets((prev) => {
      if (prev.some((p) => p.seconds === totalSecs)) return prev;
      const updated = [...prev, newPreset].sort((a, b) => a.seconds - b.seconds);
      try {
        localStorage.setItem('rv_custom_timer_presets', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    handleSetTimer(totalSecs);
  };

  // Heading above the countdown: typed freely; quick-picks are the operator's own list
  const [titlePresets, setTitlePresets] = useState<string[]>(loadTimerTitlePresets);
  const currentTitle = state.timerTitle ?? DEFAULT_TIMER_TITLE;
  const updateTitlePresets = (next: string[]) => {
    setTitlePresets(next);
    saveTimerTitlePresets(next);
  };
  const handleSaveTitlePreset = (e?: React.FormEvent) => {
    e?.preventDefault();
    const title = currentTitle.trim().toUpperCase();
    if (!title || titlePresets.includes(title)) return;
    updateTitlePresets([...titlePresets, title]);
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

  // Quick Recall: a click puts the scripture in Preview (Go Live / Space to show it); "Live" sends it straight out
  const recallList = freshRecall(state.quickRecallList);
  const handlePreviewRecallVerse = (verse: VerseItem) => updateState({ stagedVerse: verse });
  const handlePushRecallVerse = (verse: VerseItem) => {
    updateState({
      activeVerse: verse,
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
  };
  const recallTime = (v: VerseItem) => (v.shownAt ? new Date(v.shownAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '');
  const recallRef = (v: VerseItem) => `${v.book} ${v.chapter}:${v.verse}${v.endVerse && v.endVerse > v.verse ? `-${v.endVerse}` : ''}`;

  // Timer projection controls
  const isTimerLive = Boolean(state.activeVerse?.isTimer && state.isOnAir);
  const isTimerFullscreen = Boolean(isTimerLive && state.displayMode === 'full');
  const isTimerRibbon = Boolean(isTimerLive && state.displayMode === 'lower-third');

  const handleProjectTimer = (mode: 'full' | 'lower-third') => {
    const timerVerse: VerseItem = {
      id: 'timer-live-countdown',
      book: 'TIMER',
      chapter: 0,
      verse: 0,
      translation: 'LIVE',
      text: 'SERVICE STARTS IN',
      isTimer: true,
    };
    updateState({
      activeVerse: timerVerse,
      displayMode: mode,
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false,
      timerRunning: true,
    });
  };

  const handleStopProjectTimer = () => {
    updateState({
      isOnAir: false,
      activeVerse: undefined,
    });
  };

  const timerMins = Math.floor(state.timerSeconds / 60);
  const timerSecs = state.timerSeconds % 60;
  const timeFormatted = `${timerMins.toString().padStart(2, '0')}:${timerSecs.toString().padStart(2, '0')}`;

  return (
    <div
      className={`bg-[#fbfaf7] dark:bg-[#0a0c10] border-t border-stone-200/90 dark:border-slate-800/80 flex flex-col select-none transition-all duration-300 shrink-0 ${
        isCollapsed ? 'h-9' : 'h-44'
      }`}
    >
      {/* Shelf Tab Bar */}
      <div className="h-9 px-4 border-b border-stone-200/90 dark:border-slate-800/80 flex items-center justify-between text-xs shrink-0 bg-[#f3f0e8] dark:bg-transparent">
        <div className="flex items-center gap-2">
          {CORE_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => showTab(isActive && !isCollapsed ? null : tab)}
                className={`px-3 py-1.5 text-xs whitespace-nowrap transition border-b-2 font-semibold flex items-center gap-1.5 cursor-pointer ${
                  isActive && !isCollapsed
                    ? 'border-amber-600 dark:border-slate-300 text-amber-800 dark:text-slate-100'
                    : 'border-transparent text-[#525866] dark:text-slate-400 hover:text-[#141926] dark:hover:text-slate-200'
                }`}
              >
                {tab === 'Target Giving' && <Target className="w-3.5 h-3.5" />}
                {tab === 'Timer' && <Clock className="w-3.5 h-3.5" />}
                {tab === 'Stage Messages' && <AlertTriangle className="w-3.5 h-3.5" />}
                {tab === 'Quick Recall' && <History className="w-3.5 h-3.5" />}
                {tab === 'Audio' && <SlidersVertical className="w-3.5 h-3.5" />}
                <span>{tab}</span>
                {tab === 'Timer' && state.timerRunning && (
                  <span className="font-mono text-[11px] text-rose-500">{timeFormatted}</span>
                )}
                {tab === 'Target Giving' && state.activeVerse?.isPledgeTracker && state.isOnAir && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                )}
                {tab === 'Quick Recall' && recallList.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-500 text-[10px] font-mono">
                    {recallList.length}
                  </span>
                )}
                {tab === 'Stage Messages' && state.stageMessage && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                )}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => showTab(isCollapsed ? activeTab : null)}
          className="flex items-center gap-1 text-xs font-semibold text-[#525866] dark:text-slate-400 hover:text-[#141926] dark:hover:text-slate-200 px-2 py-1 rounded transition cursor-pointer"
          title={isCollapsed ? 'Open the service tools' : 'Close the service tools'}
        >
          {isCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{isCollapsed ? 'Open' : 'Close'}</span>
        </button>
      </div>

      {/* Expanded Drawer Content */}
      {!isCollapsed && (
        <div className="flex-1 overflow-hidden p-3 flex flex-col justify-center">
          {/* TAB: AUDIO MIXER (what this computer sends to the sound desk) */}
          {activeTab === 'Audio' && <AudioMixerPanel state={state} updateState={updateState} />}

          {/* TAB: LIVE TARGET GIVING & PLEDGE TRACKER */}
          {activeTab === 'Target Giving' && (
            <TargetGivingShelf state={state} updateState={updateState} />
          )}

          {/* TAB 2: LIVE TIMER CONTROLLER */}
          {activeTab === 'Timer' && (
            <div className="flex-1 flex items-center justify-between gap-4 px-4 overflow-x-auto scrollbar-none">
              {/* 1. Left: Active Timer Clock & Controls */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center gap-2.5">
                  <Clock className="w-5 h-5 text-red-500 animate-pulse shrink-0" />
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 block uppercase tracking-wider">
                      Stage & Projector Countdown
                    </span>
                    <span className="text-2xl font-mono font-black text-red-500 tracking-wider">
                      {timeFormatted}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleToggleTimer}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs shadow-md transition ${
                      state.timerRunning
                        ? 'bg-amber-600 hover:bg-amber-500 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {state.timerRunning ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    <span>{state.timerRunning ? 'Pause' : 'Start'}</span>
                  </button>

                  <button
                    onClick={handleResetTimer}
                    className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
                    title="Reset to 5:00"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleAddMinutes(1)}
                    className="px-2 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-bold font-mono text-slate-700 dark:text-slate-300 transition"
                  >
                    +1M
                  </button>
                  <button
                    onClick={() => handleAddMinutes(5)}
                    className="px-2 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-bold font-mono text-slate-700 dark:text-slate-300 transition"
                  >
                    +5M
                  </button>
                </div>
              </div>

              {/* 2. Center: PROJECT TO SCREEN (FULLSCREEN & LOWER THIRD RIBBON) */}
              <div className="flex flex-col gap-1 border-x border-slate-300 dark:border-slate-800/80 px-4 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Project to Screen:
                  </span>
                  {isTimerLive && (
                    <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-500 border border-rose-500/40 animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      ON AIR ({isTimerFullscreen ? 'FULL' : 'L3 RIBBON'})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleProjectTimer('full')}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition shadow-sm ${
                      isTimerFullscreen
                        ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-400 font-black'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                    title="Project massive full-screen countdown clock to Main Projector / Cinema screens"
                  >
                    <Tv className="w-3.5 h-3.5" />
                    <span>Project Fullscreen</span>
                  </button>

                  <button
                    onClick={() => handleProjectTimer('lower-third')}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition shadow-sm ${
                      isTimerRibbon
                        ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-400 font-black'
                        : 'bg-sky-600 hover:bg-sky-500 text-white'
                    }`}
                    title="Project countdown ribbon overlay across Lower-Third (vMix / Live Stream / OBS)"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Project Ribbon (L3)</span>
                  </button>

                  {isTimerLive && (
                    <button
                      onClick={handleStopProjectTimer}
                      className="px-2.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/40 text-xs font-bold transition"
                      title="Clear timer from live screens"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* 3. Screen heading above the countdown (typed freely + the operator's saved quick-picks) */}
              <div className="flex flex-col gap-1 shrink-0 w-64 border-r border-slate-300 dark:border-slate-800/80 pr-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Screen Heading:
                </span>
                <form onSubmit={handleSaveTitlePreset} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={currentTitle}
                    onChange={(e) => updateState({ timerTitle: e.target.value })}
                    placeholder="No heading"
                    maxLength={40}
                    className="flex-1 min-w-0 bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-bold uppercase text-slate-900 dark:text-slate-100 outline-none focus:border-red-500"
                    title="Shown above the countdown on every screen. Leave empty for no heading."
                    aria-label="Screen heading"
                  />
                  <button
                    type="submit"
                    disabled={!currentTitle.trim() || titlePresets.includes(currentTitle.trim().toUpperCase())}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold shadow-sm transition cursor-pointer disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed"
                    title="Save this heading as a quick-pick"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Save</span>
                  </button>
                </form>
                <div className="flex items-center gap-1 flex-wrap">
                  {titlePresets.map((preset) => (
                    <span
                      key={preset}
                      className={`flex items-center rounded-lg text-[10px] font-semibold overflow-hidden ${
                        currentTitle.trim().toUpperCase() === preset
                          ? 'bg-red-600 text-white ring-1 ring-red-400'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <button
                        onClick={() => updateState({ timerTitle: preset })}
                        className="pl-2 pr-1 py-0.5 hover:underline cursor-pointer"
                        title={`Show "${preset}" above the countdown`}
                      >
                        {preset}
                      </button>
                      <button
                        onClick={() => updateTitlePresets(titlePresets.filter((p) => p !== preset))}
                        className="pr-1.5 pl-0.5 py-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                        title={`Remove "${preset}" from quick-picks`}
                        aria-label={`Remove ${preset}`}
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* 4. Right: Quick Timer Presets & Custom Countdown */}
              <div className="flex flex-col gap-1 shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Instant Presets:
                </span>
                <div className="flex items-center gap-1.5 flex-wrap max-w-sm">
                  {customPresets.map((p) => (
                    <button
                      key={p.label}
                      onClick={() => handleSetTimer(p.seconds)}
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        state.timerSeconds === p.seconds
                          ? 'bg-red-600 text-white font-bold ring-1 ring-red-400 shadow-sm'
                          : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* Custom Countdown Form (e.g. 35 mins) */}
                <form onSubmit={handleAddCustomPreset} className="flex items-center gap-1.5 pt-0.5">
                  <div className="flex items-center rounded-lg bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-2 py-0.5">
                    <input
                      type="number"
                      min="1"
                      max="360"
                      value={customMinutes}
                      onChange={(e) => setCustomMinutes(e.target.value)}
                      placeholder="e.g. 35"
                      className="w-12 bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-slate-100 outline-none"
                    />
                    <span className="text-[9px] text-slate-500 font-bold uppercase ml-0.5">mins</span>
                  </div>

                  <button
                    type="submit"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold shadow-sm transition cursor-pointer"
                    title="Set countdown and add as instant preset button"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Set {customMinutes || '35'}M</span>
                  </button>
                </form>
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
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between gap-3">
                <span>Scriptures shown this service · newest first</span>
                <span className="flex items-center gap-3">
                  <span className="normal-case tracking-normal font-semibold">Click to put in Preview · Live to show at once</span>
                  {recallList.length > 0 && (
                    <button
                      onClick={() => updateState({ quickRecallList: [] })}
                      className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 normal-case tracking-normal cursor-pointer"
                      title="Start an empty list (e.g. before the next service)"
                    >
                      Clear list
                    </button>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
                {recallList.length > 0 ? (
                  recallList.map((verse) => {
                    const inPreview = state.stagedVerse?.id === verse.id;
                    const onScreen = state.activeVerse?.id === verse.id && state.isOnAir;
                    return (
                      <div
                        key={verse.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handlePreviewRecallVerse(verse)}
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), handlePreviewRecallVerse(verse))}
                        className={`w-64 px-3 py-2 rounded-xl border cursor-pointer transition shrink-0 group shadow-sm hover:shadow-md ${
                          inPreview ? 'border-amber-500 bg-amber-500/10' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:border-amber-500/60'
                        }`}
                        title="Put in Preview"
                        aria-label={`Put ${recallRef(verse)} in Preview`}
                        data-recall-card
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-amber-500 transition truncate">
                            {recallRef(verse)}
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[9px] font-mono px-1 rounded bg-amber-500/20 text-amber-400">{verse.translation}</span>
                            <span className="text-[9px] text-slate-500 tabular-nums">{recallTime(verse)}</span>
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 truncate leading-relaxed" title={verse.text}>"{verse.text}"</p>
                        <div className="mt-1 flex items-center justify-between">
                          <span className="text-[9px] font-bold uppercase tracking-wider">
                            {onScreen ? <span className="text-rose-500">● On screen</span> : inPreview ? <span className="text-amber-500">In Preview</span> : null}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePushRecallVerse(verse);
                            }}
                            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
                            title="Show on the screens now"
                            aria-label={`Show ${recallRef(verse)} live`}
                          >
                            <Play className="w-2.5 h-2.5 fill-current" />
                            Live
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-slate-500 text-xs py-4">No scriptures yet this service. Every verse shown on the screens appears here.</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};