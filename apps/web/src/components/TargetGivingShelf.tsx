import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Target, TrendingUp, RotateCcw, Download, Plus, Tv, Layers, Trash2, Edit3, Check, X, Users, Sparkles, List } from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { PledgeCampaign, PledgeEntry, VerseItem } from '../data/sampleData';
import { formatMoney, formatCompactMoney, parseQuickAmount, getCampaignStats, exportPledgesToCSV } from '../utils/pledgeUtils';
import { confirmDestructiveAction, showSuccessToast, showWarningAlert } from '../utils/alerts';

interface TargetGivingShelfProps {
  state: StudioState;
  updateState: (updater: Partial<StudioState> | ((prev: StudioState) => StudioState)) => void;
}

const QUICK_TIERS = [
  100_000_000,
  50_000_000,
  20_000_000,
  15_000_000,
  10_000_000,
  5_000_000,
  2_000_000,
  1_000_000,
  500_000,
  300_000,
  200_000,
  100_000,
  50_000,
  40_000,
  30_000,
  20_000,
  10_000,
  5_000
];

export const TargetGivingShelf: React.FC<TargetGivingShelfProps> = ({ state, updateState }) => {
  const campaign = state.pledgeCampaign;
  const stats = getCampaignStats(campaign);

  const [customAmountText, setCustomAmountText] = useState('');
  const [donorNameText, setDonorNameText] = useState('');
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [tempTarget, setTempTarget] = useState(campaign.targetAmount.toString());
  const [tempTitle, setTempTitle] = useState(campaign.title);

  // The pledge list floats above the whole console (opened inside this bottom bar it was covered by the
  // panel above it), anchored to its button; a click outside it or Esc closes it
  const [pledgeListAt, setPledgeListAt] = useState<{ right: number; bottom: number } | null>(null);
  const showPledgeList = pledgeListAt !== null;
  const pledgeButtonRef = useRef<HTMLButtonElement>(null);
  const pledgeListRef = useRef<HTMLDivElement>(null);
  const setShowPledgeList = (open: boolean | ((was: boolean) => boolean)) => {
    const next = typeof open === 'function' ? open(showPledgeList) : open;
    const r = pledgeButtonRef.current?.getBoundingClientRect();
    setPledgeListAt(next && r ? { right: window.innerWidth - r.right, bottom: window.innerHeight - r.top + 8 } : null);
  };
  useEffect(() => {
    if (!showPledgeList) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (pledgeListRef.current?.contains(t) || pledgeButtonRef.current?.contains(t)) return;
      // The remove-confirmation dialog is outside the list too: leave the list open behind it
      if ((t as HTMLElement).closest?.('.swal2-container')) return;
      setPledgeListAt(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPledgeListAt(null);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [showPledgeList]);

  // Keyboard shortcut: Ctrl+Z / Cmd+Z undoes the last pledge — but not while typing in a box, where it
  // must undo the typing (it used to delete a pledge when correcting a donor's name)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (campaign.pledges.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [campaign.pledges]);

  const handleAddPledge = (amount: number, donorName?: string) => {
    if (amount <= 0) return;
    const now = new Date();
    const timeFormatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newPledge: PledgeEntry = {
      id: `pledge-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      amount,
      donorName: donorName?.trim() || undefined,
      timestamp: Date.now(),
      timeFormatted
    };

    const updatedPledges = [...campaign.pledges, newPledge];
    const updatedCampaign = {
      ...campaign,
      pledges: updatedPledges
    };

    applyCampaign(updatedCampaign);

    setCustomAmountText('');
    setDonorNameText('');
  };

  // Every change to the campaign goes through here, so a tracker on screen — or waiting in Preview — updates with it
  const applyCampaign = (updatedCampaign: PledgeCampaign) => {
    updateState((prev) => ({
      ...prev,
      pledgeCampaign: updatedCampaign,
      activeVerse: prev.activeVerse?.isPledgeTracker ? { ...prev.activeVerse, pledgeCampaign: updatedCampaign } : prev.activeVerse,
      stagedVerse: prev.stagedVerse?.isPledgeTracker ? { ...prev.stagedVerse, pledgeCampaign: updatedCampaign } : prev.stagedVerse
    }));
  };

  const handleRemovePledge = async (pledge: PledgeEntry) => {
    const confirmed = await confirmDestructiveAction({
      title: 'Remove this pledge?',
      text: `${formatMoney(pledge.amount, campaign.currency)}${pledge.donorName ? ` from ${pledge.donorName}` : ''} at ${pledge.timeFormatted} will be taken off the total.`,
      confirmButtonText: 'Yes, Remove',
      cancelButtonText: 'Cancel'
    });
    if (!confirmed) return;
    applyCampaign({ ...campaign, pledges: campaign.pledges.filter((p) => p.id !== pledge.id) });
    showSuccessToast('Pledge removed');
  };

  const handleToggleNames = () => applyCampaign({ ...campaign, showNames: !campaign.showNames });

  const handleCustomSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseQuickAmount(customAmountText);
    if (!parsed) {
      showWarningAlert('Invalid Amount', 'Please enter a valid amount (e.g. 5m, 300k, 15m, or 50000)');
      return;
    }
    handleAddPledge(parsed, donorNameText);
  };

  const handleUndo = () => {
    if (campaign.pledges.length === 0) return;
    const updatedPledges = campaign.pledges.slice(0, -1);
    const updatedCampaign = {
      ...campaign,
      pledges: updatedPledges
    };

    applyCampaign(updatedCampaign);
  };

  const handleResetAll = async () => {
    const confirmed = await confirmDestructiveAction({
      title: 'Clear all pledges and start afresh?',
      text: 'Every pledge is cleared and the total raised goes back to zero. The campaign name and goal stay as they are (edit them with the pencil).',
      confirmButtonText: 'Yes, Clear All',
      cancelButtonText: 'Cancel'
    });
    if (!confirmed) return;

    const updatedCampaign: PledgeCampaign = {
      ...campaign,
      pledges: []
    };

    applyCampaign(updatedCampaign);

    setShowPledgeList(false);
    showSuccessToast('All pledges cleared. Same goal, starting from zero.');
  };

  const handleSaveTargetSettings = () => {
    const parsed = parseQuickAmount(tempTarget);
    if (!parsed || parsed <= 0) {
      showWarningAlert('Invalid Goal Amount', 'Please enter a valid target amount (e.g. 50m, 100m, 5000000).');
      return;
    }
    const updatedCampaign = {
      ...campaign,
      title: tempTitle.trim() || 'CHURCH GIVING TARGET',
      targetAmount: parsed
    };
    applyCampaign(updatedCampaign);
    setIsEditingTarget(false);
    showSuccessToast(`Goal updated to ${formatMoney(parsed, campaign.currency)}`);
  };

  const handleExportCSV = () => {
    if (!campaign.pledges.length) {
      showWarningAlert('No Pledges Recorded', 'Log at least one pledge before exporting to CSV.');
      return;
    }
    exportPledgesToCSV(campaign);
  };

  const handleToggleMode = () => {
    const nextMode = campaign.mode === 'countdown' ? 'progress' : 'countdown';
    const updatedCampaign = {
      ...campaign,
      mode: nextMode as 'countdown' | 'progress'
    };
    applyCampaign(updatedCampaign);
  };

  // Projection Controls
  const isPledgeLive = Boolean(state.activeVerse?.isPledgeTracker && state.isOnAir);
  const isPledgeFullscreen = Boolean(isPledgeLive && state.displayMode === 'full');
  const isPledgeRibbon = Boolean(isPledgeLive && state.displayMode === 'lower-third');

  const pledgeVerseFor = (mode?: 'full' | 'lower-third'): VerseItem => ({
    id: 'pledge-live-tracker',
    book: 'TARGET',
    chapter: 0,
    verse: 0,
    translation: 'LIVE',
    confidence: 100,
    text: campaign.title,
    isPledgeTracker: true,
    pledgeCampaign: campaign,
    goLiveAs: mode
  });

  // Preview only: the Preview monitor shows it; Go Live (Space) puts it on the screens in this mode
  const previewMode = state.stagedVerse?.isPledgeTracker ? state.stagedVerse.goLiveAs : undefined;
  const handlePreviewPledge = (mode: 'full' | 'lower-third') => updateState({ stagedVerse: pledgeVerseFor(mode) });

  const handleProjectPledge = (mode: 'full' | 'lower-third') => {
    // Straight to the screens; a tracker waiting in Preview has now gone live, so it leaves Preview
    updateState((prev) => ({
      ...prev,
      stagedVerse: prev.stagedVerse?.isPledgeTracker ? null : prev.stagedVerse,
      activeVerse: pledgeVerseFor(),
      displayMode: mode,
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    }));
  };

  const handleStopProjectPledge = () => {
    updateState({
      isOnAir: false,
      activeVerse: undefined
    });
  };

  return (
    <div className="flex-1 flex flex-col justify-between px-3 py-1.5 gap-2 overflow-x-auto scrollbar-none select-none">
      {/* 1. TOP METRICS STRIP & CAMPAIGN CONTROLLER */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        {/* Left: Campaign Title & Target Editor */}
        <div className="flex items-center gap-2">
          {isEditingTarget ? (
            <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-amber-500/40">
              <input
                type="text"
                value={tempTitle}
                onChange={(e) => setTempTitle(e.target.value)}
                placeholder="Campaign Title"
                className="bg-slate-950 px-2 py-0.5 rounded text-xs text-white border border-slate-700 w-44"
              />
              <input
                type="text"
                value={tempTarget}
                onChange={(e) => setTempTarget(e.target.value)}
                placeholder="Target (e.g. 300m)"
                className="bg-slate-950 px-2 py-0.5 rounded text-xs text-amber-400 font-mono border border-slate-700 w-28"
              />
              <button
                onClick={handleSaveTargetSettings}
                className="p-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                title="Save Target"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsEditingTarget(false)}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400"
                title="Cancel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800">
                <Target className="w-4 h-4 text-amber-400 animate-pulse" />
                <span className="text-xs font-black uppercase tracking-wide text-slate-200 truncate max-w-[200px]">
                  {campaign.title}
                </span>
                <span className="text-xs font-mono font-black text-amber-400">
                  {formatMoney(campaign.targetAmount, campaign.currency)}
                </span>
                <button
                  onClick={() => {
                    setTempTitle(campaign.title);
                    setTempTarget(campaign.targetAmount.toString());
                    setIsEditingTarget(true);
                  }}
                  className="p-1 hover:text-amber-300 text-slate-400 transition"
                  title="Edit Campaign Name & Target"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
              </div>

              {/* Mode Switcher */}
              <button
                onClick={handleToggleMode}
                className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700/60 transition flex items-center gap-1"
                title="Toggle between Countdown to 0 vs Progress Thermometer"
              >
                <TrendingUp className="w-3 h-3 text-sky-400" />
                <span>Mode: {campaign.mode === 'countdown' ? 'Countdown to 0' : 'Progress Bar'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Center: Real-Time Stats (Goal, Raised, Deficit/Surplus, Pledges) */}
        <div className="flex items-center gap-2">
          {/* Goal */}
          <div className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-center">
            <span className="text-[9px] font-bold uppercase tracking-wider text-amber-400 block">
              Goal
            </span>
            <span className="text-xs font-mono font-black text-amber-300">
              {formatMoney(campaign.targetAmount, campaign.currency)}
            </span>
          </div>

          {/* Raised */}
          <div className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-center">
            <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400 block">
              Raised
            </span>
            <span className="text-xs font-mono font-black text-emerald-300">
              {formatMoney(stats.totalRaised, campaign.currency)}
            </span>
          </div>

          {/* Remaining / Deficit or Surplus */}
          <div
            className={`px-2.5 py-1 rounded-lg border text-center ${
              stats.isTargetMet
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 animate-pulse'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <span className="text-[9px] font-bold uppercase tracking-wider block">
              {stats.isTargetMet ? 'Surplus' : 'Deficit'}
            </span>
            <span className="text-xs font-mono font-black">
              {stats.isTargetMet
                ? `+${formatMoney(stats.surplus, campaign.currency)}`
                : formatMoney(stats.remaining, campaign.currency)}
            </span>
          </div>

          {/* Donors & % */}
          <div className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-center flex items-center gap-2">
            <div>
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block">
                Pledges
              </span>
              <span className="text-xs font-mono font-black text-white">
                {stats.donorCount}
              </span>
            </div>
            <div className="border-l border-slate-800 pl-2">
              <span className="text-[9px] font-bold uppercase tracking-wider text-amber-400 block">
                Progress
              </span>
              <span className="text-xs font-mono font-black text-amber-300">
                {stats.progressPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Right: PREVIEW, then PROJECT TO SCREEN BUTTONS */}
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl overflow-hidden border border-amber-500/50" role="group" aria-label="Preview before going live">
            {([['lower-third', 'Preview Strip'], ['full', 'Preview Full']] as const).map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => handlePreviewPledge(mode)}
                aria-pressed={previewMode === mode}
                className={`px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${previewMode === mode ? 'bg-amber-500 text-slate-950' : 'bg-amber-500/10 hover:bg-amber-500/25 text-amber-300'}`}
                title="Show it in the Preview monitor only; press Go Live (Space) to put it on the screens"
              >
                {label}
              </button>
            ))}
          </div>

          {isPledgeLive && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-500 border border-rose-500/40 animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              ON AIR ({isPledgeFullscreen ? 'FULL' : 'L3 RIBBON'})
            </span>
          )}

          <button
            onClick={() => handleProjectPledge('full')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm ${
              isPledgeFullscreen
                ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-400 font-black'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
            title="Project massive full-screen countdown / thermometer to Main Projector / Cinema screens"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Project Fullscreen</span>
          </button>

          <button
            onClick={() => handleProjectPledge('lower-third')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm ${
              isPledgeRibbon
                ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-400 font-black'
                : 'bg-sky-600 hover:bg-sky-500 text-white'
            }`}
            title="Project live target tracker ribbon overlay across Lower-Third (vMix / Live Stream / OBS)"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Project Ribbon (L3)</span>
          </button>

          {isPledgeLive && (
            <button
              onClick={handleStopProjectPledge}
              className="px-2 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/40 text-xs font-bold transition"
              title="Clear target tracker from live screens"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* 2. BOTTOM ENTRY DECK: 1-TAP TILES + SMART INPUT + AUDIT ACTIONS */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        {/* Left: 1-Tap Quick Tiers (Sub-Second Logging) */}
        <div className="flex-1 flex items-center gap-1 sm:gap-1.5 flex-wrap min-w-0 py-0.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-900 dark:text-white shrink-0 mr-0.5">
            Quick 1-Tap:
          </span>
          {QUICK_TIERS.map((tier) => (
            <button
              key={tier}
              onClick={() => handleAddPledge(tier)}
              className="px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/30 text-slate-900 dark:text-white hover:text-amber-700 dark:hover:text-amber-200 text-[11px] font-mono font-black transition active:scale-95 shadow-sm shrink-0"
              title={`Click to instantly add ${formatMoney(tier, campaign.currency)}`}
            >
              +{formatCompactMoney(tier, campaign.currency)}
            </button>
          ))}
        </div>

        {/* Center: Smart Input Box (Handles '5m', '250k', '500000', optional donor name) */}
        <form onSubmit={handleCustomSubmit} className="flex items-center gap-1.5 shrink-0">
          <input
            type="text"
            value={donorNameText}
            onChange={(e) => setDonorNameText(e.target.value)}
            placeholder="Donor / Group (Optional)"
            className="w-36 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <input
            type="text"
            value={customAmountText}
            onChange={(e) => setCustomAmountText(e.target.value)}
            placeholder="Amount (e.g. 5m, 250k)"
            className="w-36 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold text-amber-400 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 transition shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        {/* Right: Clear All (Start Afresh), Export CSV */}
        <div className="flex items-center gap-1.5 shrink-0 border-l border-slate-300 dark:border-slate-800 pl-3">
          <button
            onClick={handleResetAll}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 hover:text-rose-200 text-xs font-bold transition shadow-sm cursor-pointer active:scale-95"
            title="Clear all pledges and start from zero (the name and goal stay)"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>Clear All (Start Afresh)</span>
          </button>

          <div className="relative">
            <button
              ref={pledgeButtonRef}
              onClick={() => setShowPledgeList((v) => !v)}
              aria-expanded={showPledgeList}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition ${showPledgeList ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'}`}
              title="Every pledge, with a delete button on each; and whether names show on screen"
            >
              <List className="w-3.5 h-3.5" />
              <span>Pledges ({campaign.pledges.length})</span>
            </button>
            {pledgeListAt && createPortal(
              <div
                ref={pledgeListRef}
                className="fixed w-80 max-h-80 flex flex-col rounded-xl border border-slate-700 bg-slate-900 shadow-2xl z-[60]"
                style={{ right: pledgeListAt.right, bottom: pledgeListAt.bottom }}
                role="dialog"
                aria-label="Pledges"
              >
                <label className="flex items-center gap-2 px-3 py-2 border-b border-slate-800 text-xs font-bold text-slate-200 cursor-pointer select-none">
                  <input type="checkbox" checked={Boolean(campaign.showNames)} onChange={handleToggleNames} className="rounded text-amber-500" />
                  <span>Show names on screen</span>
                </label>
                <p className="px-3 pt-1.5 text-[10px] text-slate-400">
                  {campaign.showNames ? 'A new pledge shows "+amount · name" on screen.' : 'Off: screens show the amount only. Names stay here and in the export.'}
                </p>
                <div className="flex-1 overflow-y-auto py-1">
                  {campaign.pledges.length === 0 ? (
                    <p className="px-3 py-3 text-xs text-slate-400">No pledges yet.</p>
                  ) : (
                    [...campaign.pledges].reverse().map((p) => (
                      <div key={p.id} className="flex items-center gap-2 px-3 py-1 text-xs hover:bg-slate-800/70" data-pledge-row>
                        <span className="text-slate-500 font-mono w-16 shrink-0">{p.timeFormatted}</span>
                        <span className="font-mono font-black text-amber-300 shrink-0">{formatMoney(p.amount, campaign.currency)}</span>
                        <span className="flex-1 min-w-0 truncate text-slate-300">{p.donorName || ''}</span>
                        <button
                          onClick={() => void handleRemovePledge(p)}
                          className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                          title="Remove this pledge"
                          aria-label={`Remove ${formatMoney(p.amount, campaign.currency)} pledge`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>,
              document.body
            )}
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 transition"
            title="Download complete ledger spreadsheet (CSV) for Church Accounting"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>
    </div>
  );
};
