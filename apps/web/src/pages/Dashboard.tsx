import { BibleLibraryPane } from '../components/BibleLibraryPane';
import { AnnouncementsStudioPane } from '../components/AnnouncementsStudioPane';
import { MusicStudioPane } from '../components/MusicStudioPane';
import { ServiceOrderPane } from '../components/ServiceOrderPane';
import { SettingsModal } from '../components/SettingsModal';
import { NetworkCastModal } from '../components/NetworkCastModal';
import { MultiViewMatrixModal } from '../components/MultiViewMatrixModal';

import React, { useState, useEffect } from 'react';
import { Header } from '../components/Header';
import { LeftDock } from '../components/LeftDock';
import { TranscriptionPane } from '../components/TranscriptionPane';
import { EnginePane } from '../components/EnginePane';
import { LiveOutputPane } from '../components/LiveOutputPane';
import { TemplateShelf } from '../components/TemplateShelf';
import { useStudioState } from '../stores/studioStore';
import { useRealAudioRecognition } from '../hooks/useRealAudioRecognition';
import { useBroadcastHotkeys } from '../hooks/useBroadcastHotkeys';
import { fetchScripturePassage } from '../services/bibleService';
import { Keyboard, Zap } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { state, updateState } = useStudioState();
  const [liveSegments, setLiveSegments] = useState<Array<{ id: string; timestamp: string; text: string }>>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showHotkeysModal, setShowHotkeysModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showNetworkCastModal, setShowNetworkCastModal] = useState(false);
  const [showMultiViewModal, setShowMultiViewModal] = useState(false);
  const [activeModule, setActiveModule] = useState<'sermon' | 'lyrics' | 'announcements' | 'bible' | 'service'>('sermon');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };



  const handleTranscript = (text: string, isFinal: boolean) => {
    updateState({ hearingText: text });

    if (isFinal) {
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0];
      setLiveSegments((prev) => [
        { id: String(Date.now()), timestamp: timeStr, text },
        ...prev.slice(0, 30)
      ]);
    }
  };

  
  const handleTranslationSwitch = async (targetTranslation: string, source: 'voice' | 'manual' = 'manual') => {
    // Only switch if activeVerse is a scripture
    if (!state.activeVerse || state.activeVerse.isSong || state.activeVerse.isAnnouncement) {
      updateState({ selectedTranslation: targetTranslation });
      showToast(`📖 Translation default set to ${targetTranslation}`);
      return;
    }

    const { book, chapter, verse } = state.activeVerse;
    showToast(`⚡ SWAPPING TO ${targetTranslation} (${source === 'voice' ? 'Voice Directive' : '1-Tap'})...`);

    const result = await fetchScripturePassage(book, chapter, verse, targetTranslation);
    
    updateState({
      selectedTranslation: targetTranslation,
      activeVerse: {
        ...state.activeVerse,
        id: `${book}-${chapter}-${verse}-${targetTranslation}`.toLowerCase(),
        translation: targetTranslation,
        text: result.text
      }
    });

    showToast(`⚡ LIVE: ${book} ${chapter}:${verse} (${targetTranslation})`);
  };

  // Wire Global Broadcast Keyboard Hotkeys
  useBroadcastHotkeys({
    state,
    updateState,
    onShowToast: showToast,
    onSwitchTranslation: handleTranslationSwitch
  });

  const handleScriptureDetected = async (detected: {
    book: string;
    chapter: number;
    verse: number;
    rawText: string;
    translation?: string;
    isThematic?: boolean;
    themeTitle?: string;
    relatedPassages?: string[];
  }) => {
    const activeTranslation = detected.translation || state.selectedTranslation;
    if (detected.translation) {
      updateState({ selectedTranslation: detected.translation });
    }

    const verseKey = `${detected.book} ${detected.chapter}:${detected.verse}`;
    const alertLabel = detected.isThematic
      ? `${verseKey} (${activeTranslation}) · [Topic: ${detected.themeTitle}]`
      : `${verseKey} (${activeTranslation})`;

    updateState({
      detectedAlert: { verse: alertLabel, confidence: detected.isThematic ? 96 : 99 },
      detectedTopic: detected.isThematic ? {
        topic: detected.themeTitle || 'Sermon Theme',
        primaryVerse: `${verseKey} (${activeTranslation})`,
        relatedVerses: detected.relatedPassages || []
      } : state.detectedTopic
    });
    setTimeout(() => {
      updateState((prev) => ({ ...prev, detectedAlert: null }));
    }, 6000);

    // Fetch verified scripture text from offline library / cache / cloud
    const result = await fetchScripturePassage(detected.book, detected.chapter, detected.verse, activeTranslation);

    const verifiedVerse = {
      id: `${detected.book}-${detected.chapter}-${detected.verse}-${activeTranslation}`.toLowerCase(),
      book: detected.book,
      chapter: detected.chapter,
      verse: detected.verse,
      translation: activeTranslation,
      confidence: detected.isThematic ? 96 : 99,
      text: result.text
    };

    if (state.isAutoLive) {
      // Hands-free Mode: Pushes directly to live projection
      updateState({
        activeVerse: verifiedVerse,
        stagedVerse: null,
        isOnAir: true,
        isTextCleared: false,
        isBlackout: false
      });
      if (detected.isThematic) {
        showToast(`✦ THEME AUTO-LIVE: "${detected.themeTitle}" ➔ ${verseKey} (${activeTranslation})`);
      } else {
        showToast(`⚡ AUTO-LIVE: ${verseKey} (${activeTranslation}) [Source: ${result.source}]`);
      }
    } else {
      // Supervised Mode (DEFAULT): Safe staging in Preview Deck. Live screen DOES NOT CHANGE until operator accepts!
      updateState({
        stagedVerse: verifiedVerse
      });
      if (detected.isThematic) {
        showToast(`✦ THEME STAGED: "${detected.themeTitle}" ➔ ${verseKey} · Click Accept to Project`);
      } else {
        showToast(`🛡 DETECTED: ${verseKey} (${activeTranslation}) · [PRESS SPACE OR CLICK ACCEPT TO PROJECT]`);
      }
    }
  };

  const {
    isListening,
    audioLevel,
    micError,
    audioDevices,
    selectedDeviceId,
    switchAudioDevice,
    enginePreference,
    activeEngine,
    offlineProgress,
    startListening,
    stopListening,
    switchEngine,
    preloadOfflineModel
  } = useRealAudioRecognition({
    onTranscript: handleTranscript,
    onScriptureDetected: handleScriptureDetected,
    onTranslationSwitchRequested: (targetTr) => handleTranslationSwitch(targetTr, 'voice'),
    isContextEnabled: state.isContextEnabled
  });

  // Auto-Dismiss Timer: Automatically hides the lower-third scripture to return 100% full screen to pastor camera
  useEffect(() => {
    if (!state.autoDismissSeconds || state.autoDismissSeconds <= 0 || state.isTextCleared || !state.activeVerse) {
      return;
    }

    const timer = setTimeout(() => {
      updateState({ isTextCleared: true });
      showToast(`🎥 Returned to 100% Camera (Auto-Dismiss: ${state.autoDismissSeconds}s)`);
    }, state.autoDismissSeconds * 1000);

    return () => clearTimeout(timer);
  }, [state.activeVerse?.id, state.autoDismissSeconds, state.isTextCleared]);

  const toggleMic = () => {
    if (isListening) {
      stopListening();
      updateState({ hearingText: '' });
    } else {
      startListening();
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-100 dark:bg-[#0a0c10] text-slate-800 dark:text-slate-100 font-sans relative transition-colors">
      {/* Top Application Bar */}
      <Header
        state={state}
        updateState={updateState}
        isListening={isListening}
        audioLevel={audioLevel}
        micError={micError}
        audioDevices={audioDevices}
        selectedDeviceId={selectedDeviceId}
        onSwitchAudioDevice={switchAudioDevice}
        enginePreference={enginePreference}
        activeEngine={activeEngine}
        offlineProgress={offlineProgress}
        onSwitchEngine={switchEngine}
        onPreloadOfflineModel={preloadOfflineModel}
        onToggleMic={toggleMic}
        onOpenHotkeys={() => setShowHotkeysModal(true)}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenNetworkCast={() => setShowNetworkCastModal(true)}
        onOpenMultiView={() => setShowMultiViewModal(true)}
      />

      {/* Main Studio Body: Left Dock + 3 Columns */}
      <div className="flex-1 flex overflow-hidden">
        <LeftDock
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          onOpenSettings={() => setShowSettingsModal(true)}
          onOpenNetworkCast={() => setShowNetworkCastModal(true)}
          onOpenMultiView={() => setShowMultiViewModal(true)}
        />
        {activeModule === 'bible' ? (
          <div className="flex-1 flex overflow-hidden">
            <BibleLibraryPane state={state} updateState={updateState} onShowToast={showToast} />
            <div className="w-[450px] border-l border-slate-300 dark:border-slate-800/80 flex flex-col">
              <LiveOutputPane state={state} updateState={updateState} />
            </div>
          </div>
        ) : activeModule === 'announcements' ? (
          <div className="flex-1 flex overflow-hidden">
            <AnnouncementsStudioPane state={state} updateState={updateState} />
            <div className="w-[450px] border-l border-slate-300 dark:border-slate-800/80 flex flex-col">
              <LiveOutputPane state={state} updateState={updateState} />
            </div>
          </div>
        ) : activeModule === 'lyrics' ? (
          <div className="flex-1 flex overflow-hidden">
            <MusicStudioPane state={state} updateState={updateState} />
            <div className="w-[450px] border-l border-slate-300 dark:border-slate-800/80 flex flex-col">
              <LiveOutputPane state={state} updateState={updateState} />
            </div>
          </div>
        ) : activeModule === 'service' ? (
          <div className="flex-1 flex overflow-hidden">
            <ServiceOrderPane
              state={state}
              updateState={updateState}
              onNavigateModule={setActiveModule}
            />
            <div className="w-[450px] border-l border-slate-300 dark:border-slate-800/80 flex flex-col">
              <LiveOutputPane state={state} updateState={updateState} />
            </div>
          </div>
        ) : (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-3 overflow-hidden">
            <TranscriptionPane liveSegments={liveSegments} />
            <EnginePane state={state} updateState={updateState} />
            <LiveOutputPane state={state} updateState={updateState} />
          </div>
        )}
      </div>

      {/* Bottom Template & Media Drawer */}
      <TemplateShelf state={state} updateState={updateState} />

      {/* Tactile Hotkeys Quick Reference Toggle (Bottom Left) */}
      <button
        onClick={() => setShowHotkeysModal(true)}
        className="fixed bottom-3 left-16 z-40 flex items-center gap-1.5 px-2.5 py-1 rounded bg-white dark:bg-slate-800/90 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-[11px] text-amber-600 dark:text-amber-400 font-semibold transition shadow-lg backdrop-blur-sm"
      >
        <Keyboard className="w-3.5 h-3.5" />
        <span>Hotkeys [Space, Esc, C, 1-6]</span>
      </button>

      {/* Floating Action / Hotkey Toast Feedback (Top-Center) */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 transform -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500 text-slate-950 font-bold text-xs shadow-2xl animate-fade-in">
          <Zap className="w-3.5 h-3.5 fill-current" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Supervised Operator Approval Dock: Safeguards projection so scriptures never show unsupervised */}
      {state.stagedVerse && !state.isAutoLive && (
        <div className="fixed bottom-14 left-1/2 transform -translate-x-1/2 z-50 animate-fade-in">
          <div className="flex items-center gap-3 bg-slate-900/95 dark:bg-black/95 text-white border-2 border-amber-500 rounded-2xl px-5 py-3 shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping shrink-0"></span>
              <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/40 shrink-0">
                PENDING APPROVAL
              </span>
            </div>

            <div className="max-w-md">
              <div className="text-xs font-bold text-amber-400">
                {state.stagedVerse.book} {state.stagedVerse.chapter}:{state.stagedVerse.verse} ({state.stagedVerse.translation})
              </div>
              <div className="text-[11px] text-slate-300 line-clamp-1 italic">
                "{state.stagedVerse.text}"
              </div>
            </div>

            <div className="flex items-center gap-2 border-l border-slate-700 pl-3 shrink-0">
              <button
                onClick={() => {
                  const staged = state.stagedVerse!;
                  updateState({
                    activeVerse: staged,
                    stagedVerse: null,
                    isOnAir: true,
                    isTextCleared: false,
                    isBlackout: false
                  });
                  showToast(`⚡ PROJECTED: ${staged.book} ${staged.chapter}:${staged.verse}`);
                }}
                className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/25 transition active:scale-95 cursor-pointer"
              >
                <span>⚡ ACCEPT & PROJECT (Space)</span>
              </button>

              <button
                onClick={() => {
                  updateState({ stagedVerse: null });
                  showToast('✕ Staged scripture dismissed');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                title="Dismiss without projecting"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Repositioned Detected Scripture Toast (Top-Right, Above Column 02, NEVER blocking Live Output!) */}
      {state.detectedAlert && (
        <div className="fixed top-16 right-6 z-50 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-900/95 border border-purple-500/60 backdrop-blur-md shadow-2xl shadow-purple-950/50 animate-slide-up">
          <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
            ✦
          </div>
          <div className="pr-2">
            <span className="text-[9px] font-bold uppercase tracking-wider text-purple-400 block">AI Detected Scripture</span>
            <span className="text-xs font-bold text-slate-100">
              {state.detectedAlert.verse} · {state.detectedAlert.confidence}%
            </span>
          </div>
          <button
            onClick={() => updateState({ detectedAlert: null })}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 text-xs ml-1"
            title="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      {/* Hotkeys Cheatsheet Modal */}
      {showHotkeysModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold">
                <Keyboard className="w-5 h-5" />
                <span>Broadcast Studio Hotkeys</span>
              </div>
              <button
                onClick={() => setShowHotkeysModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between p-2 rounded bg-slate-800/60 items-center">
                <span className="text-slate-300">Push to Live / Go Live</span>
                <kbd className="px-2 py-1 rounded bg-slate-950 font-mono text-amber-400 font-bold">Spacebar</kbd>
              </div>
              <div className="flex justify-between p-2 rounded bg-slate-800/60 items-center">
                <span className="text-slate-300">Emergency Blackout</span>
                <kbd className="px-2 py-1 rounded bg-slate-950 font-mono text-rose-400 font-bold">Escape</kbd>
              </div>
              <div className="flex justify-between p-2 rounded bg-slate-800/60 items-center">
                <span className="text-slate-300">Clear Text (Leave background live)</span>
                <kbd className="px-2 py-1 rounded bg-slate-950 font-mono text-amber-400 font-bold">C</kbd>
              </div>
              <div className="flex justify-between p-2 rounded bg-slate-800/60 items-center">
                <span className="text-slate-300">Next Verse / Previous Verse</span>
                <kbd className="px-2 py-1 rounded bg-slate-950 font-mono text-sky-400 font-bold">→ / ←</kbd>
              </div>
              <div className="flex justify-between p-2 rounded bg-slate-800/60 items-center">
                <span className="text-slate-300">Switch to KJV</span>
                <kbd className="px-2 py-1 rounded bg-slate-950 font-mono text-amber-400 font-bold">1</kbd>
              </div>
              <div className="flex justify-between p-2 rounded bg-slate-800/60 items-center">
                <span className="text-slate-300">Switch to NIV</span>
                <kbd className="px-2 py-1 rounded bg-slate-950 font-mono text-amber-400 font-bold">2</kbd>
              </div>
              <div className="flex justify-between p-2 rounded bg-slate-800/60 items-center">
                <span className="text-slate-300">Switch to AMP (Amplified)</span>
                <kbd className="px-2 py-1 rounded bg-slate-950 font-mono text-amber-400 font-bold">3</kbd>
              </div>
              <div className="flex justify-between p-2 rounded bg-slate-800/60 items-center">
                <span className="text-slate-300">Switch to NLT</span>
                <kbd className="px-2 py-1 rounded bg-slate-950 font-mono text-amber-400 font-bold">4</kbd>
              </div>
              <div className="flex justify-between p-2 rounded bg-slate-800/60 items-center">
                <span className="text-slate-300">Switch to MSG (Message)</span>
                <kbd className="px-2 py-1 rounded bg-slate-950 font-mono text-amber-400 font-bold">5</kbd>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Studio Settings Hardware Modal */}
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        state={state}
        updateState={updateState}
        audioLevel={audioLevel}
      />

      {/* Network Cast & Display URLs Hub */}
      <NetworkCastModal
        isOpen={showNetworkCastModal}
        onClose={() => setShowNetworkCastModal(false)}
      />

      {/* Live 3-Screen Multi-View Matrix Monitor */}
      <MultiViewMatrixModal
        isOpen={showMultiViewModal}
        onClose={() => setShowMultiViewModal(false)}
        state={state}
        updateState={updateState}
      />
    </div>
  );
};
