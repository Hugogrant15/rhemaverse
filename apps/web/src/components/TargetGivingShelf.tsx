import React, { useState, useEffect } from 'react';
import { Target, TrendingUp, RotateCcw, Download, Plus, Tv, Layers, Trash2, Edit3, Check, X, Users, Sparkles } from 'lucide-react';
import { StudioState } from '../stores/studioStore';
import { PledgeCampaign, PledgeEntry, VerseItem } from '../data/sampleData';
import { formatMoney, formatCompactMoney, parseQuickAmount, getCampaignStats, exportPledgesToCSV } from '../utils/pledgeUtils';
import { BroadcastSwal, confirmDestructiveAction, showSuccessToast } from '../utils/alerts';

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

  // Keyboard shortcut: Ctrl+Z / Cmd+Z for 1-tap Undo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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

    updateState((prev) => {
      const isCurrentlyProjected = prev.activeVerse?.isPledgeTracker;
      let nextVerse = prev.activeVerse;

      // If already on air, live-update the verse object immediately
      if (isCurrentlyProjected) {
        nextVerse = {
          ...prev.activeVerse,
          pledgeCampaign: updatedCampaign
        };
      }

      return {
        ...prev,
        pledgeCampaign: updatedCampaign,
        activeVerse: nextVerse
      };
    });

    setCustomAmountText('');
    setDonorNameText('');
  };

  const handleCustomSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseQuickAmount(customAmountText);
    if (!parsed) {
      BroadcastSwal.fire({
        icon: 'warning',
        title: 'Invalid Amount',
        text: 'Please enter a valid amount (e.g. 5m, 300k, 15m, or 50000)'
      });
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

    updateState((prev) => {
      const isCurrentlyProjected = prev.activeVerse?.isPledgeTracker;
      let nextVerse = prev.activeVerse;
      if (isCurrentlyProjected) {
        nextVerse = {
          ...prev.activeVerse,
          pledgeCampaign: updatedCampaign
        };
      }
      return {
        ...prev,
        pledgeCampaign: updatedCampaign,
        activeVerse: nextVerse
      };
    });
  };

  const handleResetAll = async () => {
    const confirmed = await confirmDestructiveAction({
      title: 'Reset & Clear All Giving Data?',
      text: 'This will clear all pledges, reset total raised to ₦0, and allow you to set a fresh goal amount to start afresh.',
      confirmButtonText: 'Yes, Clear All',
      cancelButtonText: 'Cancel'
    });
    if (!confirmed) return;

    const updatedCampaign: PledgeCampaign = {
      ...campaign,
      targetAmount: 0,
      pledges: []
    };

    updateState((prev) => {
      const isCurrentlyProjected = prev.activeVerse?.isPledgeTracker;
      let nextVerse = prev.activeVerse;
      if (isCurrentlyProjected) {
        nextVerse = {
          ...prev.activeVerse,
          pledgeCampaign: updatedCampaign
        };
      }
      return {
        ...prev,
        pledgeCampaign: updatedCampaign,
        activeVerse: nextVerse
      };
    });

    setTempTarget('0');
    setIsEditingTarget(true);
    showSuccessToast('Target Giving reset! Ready for a new campaign.');
  };

  const handleSaveTargetSettings = () => {
    const parsed = parseQuickAmount(tempTarget);
    if (!parsed || parsed <= 0) {
      BroadcastSwal.fire({
        icon: 'warning',
        title: 'Invalid Goal Amount',
        text: 'Please enter a valid target amount (e.g. 50m, 100m, 5000000).'
      });
      return;
    }
    const updatedCampaign = {
      ...campaign,
      title: tempTitle.trim() || 'CHURCH GIVING TARGET',
      targetAmount: parsed
    };
    updateState((prev) => {
      const isCurrentlyProjected = prev.activeVerse?.isPledgeTracker;
      let nextVerse = prev.activeVerse;
      if (isCurrentlyProjected) {
        nextVerse = {
          ...prev.activeVerse,
          pledgeCampaign: updatedCampaign
        };
      }
      return {
        ...prev,
        pledgeCampaign: updatedCampaign,
        activeVerse: nextVerse
      };
    });
    setIsEditingTarget(false);
    showSuccessToast(`Goal updated to ${formatMoney(parsed, campaign.currency)}`);
  };

  const handleExportCSV = () => {
    if (!campaign.pledges.length) {
      BroadcastSwal.fire({
        icon: 'info',
        title: 'No Pledges Recorded',
        text: 'Log at least one pledge before exporting to CSV.'
      });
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
    updateState((prev) => {
      const isCurrentlyProjected = prev.activeVerse?.isPledgeTracker;
      let nextVerse = prev.activeVerse;
      if (isCurrentlyProjected) {
        nextVerse = {
          ...prev.activeVerse,
          pledgeCampaign: updatedCampaign
        };
      }
      return {
        ...prev,
        pledgeCampaign: updatedCampaign,
        activeVerse: nextVerse
      };
    });
  };

  // Projection Controls
  const isPledgeLive = Boolean(state.activeVerse?.isPledgeTracker && state.isOnAir);
  const isPledgeFullscreen = Boolean(isPledgeLive && state.displayMode === 'full');
  const isPledgeRibbon = Boolean(isPledgeLive && state.displayMode === 'lower-third');

  const handleProjectPledge = (mode: 'full' | 'lower-third') => {
    const pledgeVerse: VerseItem = {
      id: 'pledge-live-tracker',
      book: 'TARGET',
      chapter: 0,
      verse: 0,
      translation: 'LIVE',
      text: campaign.title,
      isPledgeTracker: true,
      pledgeCampaign: campaign
    };

    updateState({
      activeVerse: pledgeVerse,
      displayMode: mode,
      isOnAir: true,
      isTextCleared: false,
      isBlackout: false
    });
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

        {/* Right: PROJECT TO SCREEN BUTTONS */}
        <div className="flex items-center gap-2">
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
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0 mr-0.5">
            Quick 1-Tap:
          </span>
          {QUICK_TIERS.map((tier) => (
            <button
              key={tier}
              onClick={() => handleAddPledge(tier)}
              className="px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/30 text-amber-300 hover:text-amber-200 text-[11px] font-mono font-black transition active:scale-95 shadow-sm shrink-0"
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
            title="Clear all pledges, total raised, surplus, and goal to start afresh"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>Clear All (Start Afresh)</span>
          </button>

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
