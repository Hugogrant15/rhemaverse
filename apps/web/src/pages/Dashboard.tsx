import { BibleLibraryPane } from '../components/BibleLibraryPane';
import { AnnouncementsStudioPane } from '../components/AnnouncementsStudioPane';
import { MusicStudioPane } from '../components/MusicStudioPane';
import { ServiceOrderPane } from '../components/ServiceOrderPane';
import { SettingsModal } from '../components/SettingsModal';
import { NetworkCastModal } from '../components/NetworkCastModal';
import { MultiViewMatrixModal } from '../components/MultiViewMatrixModal';

import React, { useState, useEffect, useRef } from 'react';
import { Header } from '../components/Header';
import { LeftDock } from '../components/LeftDock';
import { TranscriptionPane } from '../components/TranscriptionPane';
import { EnginePane } from '../components/EnginePane';
import { LiveOutputPane } from '../components/LiveOutputPane';
import { TemplateShelf } from '../components/TemplateShelf';
import { useStudioState } from '../stores/studioStore';
import { useRealAudioRecognition, ActiveSpeechEngine } from '../hooks/useRealAudioRecognition';
import { useBroadcastHotkeys } from '../hooks/useBroadcastHotkeys';
import { fetchScripturePassage } from '../services/bibleService';
import { normalizeBibleBook } from '../data/bibleMetadata';
import { Keyboard, Zap } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { state, updateState } = useStudioState();
  const stateRef = useRef(state);
  stateRef.current = state;
  const activeEngineRef = useRef<ActiveSpeechEngine>('cloud');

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
    updateState((prev) => ({ ...prev, hearingText: text }));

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
    const currentState = stateRef.current;
    // Only switch if activeVerse is a scripture
    if (!currentState.activeVerse || currentState.activeVerse.isSong || currentState.activeVerse.isAnnouncement) {
      updateState((prev) => ({ ...prev, selectedTranslation: targetTranslation }));
      showToast(`📖 Translation default set to ${targetTranslation}`);
      return;
    }

    const { book, chapter, verse } = currentState.activeVerse;
    showToast(`⚡ SWAPPING TO ${targetTranslation} (${source === 'voice' ? 'Voice Directive' : '1-Tap'})...`);

    const result = await fetchScripturePassage(book, chapter, verse, targetTranslation);
    
    if (result.source === 'not_found' || !result.text) {
      showToast(`⚠️ Translation ${targetTranslation} unavailable for ${book} ${chapter}:${verse}`);
      return;
    }

    updateState((prev) => ({
      ...prev,
      selectedTranslation: targetTranslation,
      activeVerse: prev.activeVerse ? {
        ...prev.activeVerse,
        id: `${book}-${chapter}-${verse}-${targetTranslation}`.toLowerCase(),
        translation: targetTranslation,
        text: result.text
      } : prev.activeVerse
    }));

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
    const canonicalBook = normalizeBibleBook(detected.book);
    if (!canonicalBook) {
      console.warn(`Ignoring non-canonical scripture detection: ${detected.book}`);
      return;
    }

    const currentState = stateRef.current;
    const activeTranslation = detected.translation || currentState.selectedTranslation;
    if (detected.translation) {
      const explicitTr = detected.translation;
      updateState((prev) => ({ ...prev, selectedTranslation: explicitTr }));
    }

    const verseKey = `${canonicalBook} ${detected.chapter}:${detected.verse}`;
    const alertLabel = detected.isThematic
      ? `${verseKey} (${activeTranslation}) · [Topic: ${detected.themeTitle}]`
      : `${verseKey} (${activeTranslation})`;

    const channel: 'whisper_ai' | 'cloud_voice_ai' =
      activeEngineRef.current === 'offline_ai' ? 'whisper_ai' : 'cloud_voice_ai';

    updateState((prev) => ({
      ...prev,
      detectedAlert: {
        id: String(Date.now()),
        channel,
        verse: alertLabel,
        confidence: detected.isThematic ? 96 : 99,
        timestamp: Date.now()
      },
      detectedTopic: detected.isThematic ? {
        topic: detected.themeTitle || 'Sermon Theme',
        primaryVerse: `${verseKey} (${activeTranslation})`,
        relatedVerses: detected.relatedPassages || []
      } : prev.detectedTopic
    }));
    setTimeout(() => {
      updateState((prev) => ({ ...prev, detectedAlert: null }));
    }, 6000);

    // Fetch verified scripture text from offline library / cache / cloud
    const result = await fetchScripturePassage(canonicalBook, detected.chapter, detected.verse, activeTranslation);

    if (result.source === 'not_found' || !result.text) {
      console.warn(`[RhemaVerse] Scripture citation not found: ${verseKey}`);
      showToast(`⚠️ Citation Not Found: ${result.error || verseKey}`);
      return;
    }

    const verifiedVerse = {
      id: `${canonicalBook}-${detected.chapter}-${detected.verse}-${activeTranslation}`.toLowerCase(),
      book: canonicalBook,
      chapter: detected.chapter,
      verse: detected.verse,
      translation: activeTranslation,
      confidence: detected.isThematic ? 96 : 99,
      text: result.text
    };

    // Evaluate live Auto-Live flag from stateRef (avoids stale closures from initial render)
    const isAutoLive = Boolean(stateRef.current.isAutoLive);

    if (isAutoLive) {
      // Hands-free Mode: Pushes directly to live projection
      updateState((prev) => ({
        ...prev,
        activeVerse: verifiedVerse,
        bibleNavigation: {
          book: canonicalBook,
          chapter: detected.chapter,
          verse: detected.verse,
          translation: activeTranslation
        },
        stagedVerse: null,
        isOnAir: true,
        isTextCleared: false,
        isBlackout: false
      }));
      if (detected.isThematic) {
        showToast(`✦ THEME AUTO-LIVE: "${detected.themeTitle}" ➔ ${verseKey} (${activeTranslation})`);
      } else {
        showToast(`⚡ AUTO-LIVE: ${verseKey} (${activeTranslation}) [Source: ${result.source}]`);
      }
    } else {
      // Supervised Mode (DEFAULT): Safe staging in Preview Deck. Live screen DOES NOT CHANGE until operator accepts!
      updateState((prev) => ({
        ...prev,
        stagedVerse: verifiedVerse,
        bibleNavigation: {
          book: canonicalBook,
          chapter: detected.chapter,
          verse: detected.verse,
          translation: activeTranslation
        }
      }));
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
    onRecallRequested: () => {
      updateState((prev) => {
        if (prev.activeVerse) {
          return { ...prev, isTextCleared: false, isBlackout: false, isOnAir: true };
        } else if (prev.quickRecallList && prev.quickRecallList.length > 0) {
          return { ...prev, activeVerse: prev.quickRecallList[0], isTextCleared: false, isBlackout: false, isOnAir: true };
        }
        return { ...prev, isTextCleared: false, isBlackout: false, isOnAir: true };
      });
      showToast('⚡ RESTORED SCRIPTURE (Pastor Voice Directive: "Bring it back")');
    },
    isContextEnabled: state.isContextEnabled
  });

  activeEngineRef.current = activeEngine;

  // Clear live voice alerts and transcripts immediately whenever mic is not active
  useEffect(() => {
    if (!isListening) {
      updateState({ hearingText: '', detectedAlert: null });
    }
  }, [isListening]);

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
      updateState({ hearingText: '', detectedAlert: null });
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
            <div className="w-[460px] shrink-0 border-l border-slate-300 dark:border-slate-800/80 flex flex-col">
              <LiveOutputPane state={state} updateState={updateState} />
            </div>
          </div>
        ) : activeModule === 'announcements' ? (
          <div className="flex-1 flex overflow-hidden">
            <AnnouncementsStudioPane state={state} updateState={updateState} />
            <div className="w-[460px] shrink-0 border-l border-slate-300 dark:border-slate-800/80 flex flex-col">
              <LiveOutputPane state={state} updateState={updateState} />
            </div>
          </div>
        ) : activeModule === 'lyrics' ? (
          <div className="flex-1 flex overflow-hidden">
            <MusicStudioPane state={state} updateState={updateState} />
            <div className="w-[460px] shrink-0 border-l border-slate-300 dark:border-slate-800/80 flex flex-col">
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
            <div className="w-[460px] shrink-0 border-l border-slate-300 dark:border-slate-800/80 flex flex-col">
              <LiveOutputPane state={state} updateState={updateState} />
            </div>
          </div>
        ) : (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-3 overflow-hidden">
            <TranscriptionPane liveSegments={liveSegments} />
            <EnginePane state={state} updateState={updateState} onShowToast={showToast} />
            <LiveOutputPane state={state} updateState={updateState} />
          </div>
        )}
      </div>

      {/* Bottom Template & Media Drawer */}
      <TemplateShelf state={state} updateState={updateState} onOpenHotkeys={() => setShowHotkeysModal(true)} />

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

      {/* Detected Scripture Toast (Channel-Gated: Only renders when mic is actively listening and alert is from a live voice channel) */}
      {isListening && state.detectedAlert && (state.detectedAlert.channel === 'whisper_ai' || state.detectedAlert.channel === 'cloud_voice_ai') && (
        <div className={`fixed top-16 right-[480px] z-50 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-900/95 backdrop-blur-md shadow-2xl animate-slide-up ${
          state.detectedAlert.channel === 'whisper_ai'
            ? 'border border-purple-500/60 shadow-purple-950/50'
            : 'border border-amber-500/60 shadow-amber-950/50'
        }`}>
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-sm ${
            state.detectedAlert.channel === 'whisper_ai'
              ? 'bg-purple-500/20 text-purple-400'
              : 'bg-amber-500/20 text-amber-400'
          }`}>
            {state.detectedAlert.channel === 'whisper_ai' ? '⚡' : '🎤'}
          </div>
          <div className="pr-2">
            <span className={`text-[9px] font-bold uppercase tracking-wider block ${
              state.detectedAlert.channel === 'whisper_ai' ? 'text-purple-400' : 'text-amber-400'
            }`}>
              {state.detectedAlert.channel === 'whisper_ai' ? 'WHISPER AI DETECTED' : 'VOICE AI DETECTED'}
            </span>
            <span className="text-xs font-bold text-slate-100">
              {state.detectedAlert.verse} · {state.detectedAlert.confidence}%
            </span>
          </div>
          <button
            onClick={() => updateState({ detectedAlert: null })}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 text-xs ml-1 cursor-pointer"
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
