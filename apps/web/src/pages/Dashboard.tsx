import { BibleLibraryPane } from '../components/BibleLibraryPane';
import { AnnouncementsStudioPane } from '../components/AnnouncementsStudioPane';
import { MusicStudioPane } from '../components/MusicStudioPane';
import { RhapsodyStudioPane } from '../components/RhapsodyStudioPane';
import { MediaBoardPane } from '../components/MediaBoardPane';
import { AudioClipPlayer } from '../components/AudioClipPlayer';
import { useMediaAutomation } from '../hooks/useMediaAutomation';
import { ServiceOrderPane } from '../components/ServiceOrderPane';
import { SettingsModal } from '../components/SettingsModal';
import { NetworkCastModal } from '../components/NetworkCastModal';
import { MultiViewMatrixModal } from '../components/MultiViewMatrixModal';
import { DesktopUpdateModal } from '../components/DesktopUpdateModal';
import { WelcomeScreen, WELCOME_SEEN_KEY, WELCOME_SESSION_KEY, type WelcomeMode } from '../components/WelcomeScreen';
import { getDesktopBridge, type DesktopUpdateState } from '../types/desktopBridge';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Header } from '../components/Header';
import { LeftDock } from '../components/LeftDock';
import { EnginePane, TranscriptSegment } from '../components/EnginePane';
import { LiveOutputPane } from '../components/LiveOutputPane';
import { TemplateShelf } from '../components/TemplateShelf';
import { useStudioState } from '../stores/studioStore';
import { useRealAudioRecognition, ActiveSpeechEngine } from '../hooks/useRealAudioRecognition';
import { useBroadcastHotkeys } from '../hooks/useBroadcastHotkeys';
import { ProgramVideoPlayer } from '../components/ProgramVideoPlayer';
import { fetchScripturePassage, fetchForLiveSwitch, verseFromResult, subscribeScriptureNotices, purgeUnsafeBibleCache, warmChapter } from '../services/bibleService';
import { QUICK_TRANSLATIONS, TRANSLATION_HOTKEYS, getTranslation, supportedTranslationOr } from '../data/translations';
import { normalizeBibleBook } from '../data/bibleMetadata';
import { Keyboard } from 'lucide-react';
import { VerseItem } from '../data/sampleData';
import { getLiveFeed, subscribeLiveFeed } from '../services/liveFeed';
import { setConsoleStateProvider } from '../services/networkSync';
import { beginLiveChange, getPendingTranslation, samePassage, setPendingTranslation } from '../services/liveChange';
import { freshRecall } from '../utils/quickRecall';

export const Dashboard: React.FC = () => {
  const { state, updateState } = useStudioState();
  const stateRef = useRef(state);
  stateRef.current = state;
  // Playlist and "when it ends" (Media board), run by this console
  const { onVideoEnded } = useMediaAutomation(state, stateRef, updateState);
  const activeEngineRef = useRef<ActiveSpeechEngine>('cloud');

  const [liveSegments, setLiveSegments] = useState<TranscriptSegment[]>([]);
  // Every verse heard (or looked up) this service, newest first; survives switching panels
  const [heardVerses, setHeardVerses] = useState<VerseItem[]>([]);
  const addHeardVerse = (verse: VerseItem) =>
    setHeardVerses((prev) => [verse, ...prev.filter((v) => v.id !== verse.id)].slice(0, 30));
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showHotkeysModal, setShowHotkeysModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showNetworkCastModal, setShowNetworkCastModal] = useState(false);
  const [showMultiViewModal, setShowMultiViewModal] = useState(false);
  const [desktopBridge] = useState(() => getDesktopBridge());
  const [appUpdate, setAppUpdate] = useState<DesktopUpdateState | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const dismissedUpdateVersionRef = useRef<string | null>(null);

  useEffect(() => {
    if (!desktopBridge) return;
    let active = true;
    const handleIncomingUpdate = (next: DesktopUpdateState) => {
      if (!active) return;
      setAppUpdate(next);
      const isActivelyProjecting = Boolean(stateRef.current.isOnAir && !stateRef.current.isBlackout);
      if (
        next.status === 'downloaded' &&
        next.availableVersion &&
        next.availableVersion !== dismissedUpdateVersionRef.current &&
        !isActivelyProjecting
      ) {
        setShowUpdateModal(true);
      }
    };
    void desktopBridge.getUpdateState().then(handleIncomingUpdate);
    const unsubscribe = desktopBridge.onUpdateState(handleIncomingUpdate);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [desktopBridge]);

  const handleCloseUpdateModal = useCallback(() => {
    dismissedUpdateVersionRef.current = appUpdate?.availableVersion ?? null;
    setShowUpdateModal(false);
  }, [appUpdate?.availableVersion]);
  const [welcomeMode, setWelcomeMode] = useState<WelcomeMode | null>(() => {
    try {
      if (localStorage.getItem(WELCOME_SEEN_KEY) !== '1') return 'first-time';
      if (sessionStorage.getItem(WELCOME_SESSION_KEY) !== '1') return 'returning';
    } catch {
      return 'first-time';
    }
    return null;
  });

  const handleDismissWelcome = useCallback(() => {
    try {
      localStorage.setItem(WELCOME_SEEN_KEY, '1');
      sessionStorage.setItem(WELCOME_SESSION_KEY, '1');
    } catch {
      // Ignore storage failures in restricted modes
    }
    setWelcomeMode(null);
  }, []);
  const [activeModule, setActiveModule] = useState<'sermon' | 'lyrics' | 'rhapsody' | 'media' | 'announcements' | 'bible' | 'service'>('sermon');

  // One message at a time; a newer one gets its full time (an older timer can't clear it early)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, ms = 2500) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), ms);
  };



  const handleTranscript = (text: string, isFinal: boolean) => {
    updateState((prev) => ({ ...prev, hearingText: text }));

    // (stopping the mic can deliver an empty "final" phrase — don't log it)
    if (isFinal && text.trim()) {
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
    const showing = currentState.activeVerse.translation;
    if (showing === targetTranslation) return;
    const isLatest = beginLiveChange();
    // The tapped button shows it is working; only a slow internet gets a message (console only, never the screens)
    setPendingTranslation(targetTranslation);
    const slow = setTimeout(() => {
      if (isLatest()) showToast(`⏳ ${targetTranslation} is loading slowly — still trying…`, 6000);
    }, 2000);

    const answer = await fetchForLiveSwitch(book, chapter, verse, targetTranslation);
    clearTimeout(slow);
    // (also when a verse step overtook it, or the button would keep showing "loading")
    if (isLatest() || getPendingTranslation() === targetTranslation) setPendingTranslation(null);
    if (!isLatest()) return; // a newer swap / verse change happened while this one was loading

    if (!answer.ok) {
      // Keep what is on screen rather than put up a translation nobody asked for
      showToast(`⚠️ ${answer.reason} — still showing ${showing}`, 5000);
      return;
    }
    const result = answer.result;

    updateState((prev) =>
      samePassage(prev.activeVerse, { book, chapter, verse })
        ? {
            ...prev,
            // Keep the operator's choice (next verses try it again) — unless it's a translation we no longer offer
            selectedTranslation: supportedTranslationOr(targetTranslation, prev.selectedTranslation),
            activeVerse: { ...prev.activeVerse, ...verseFromResult(result) }
          }
        : prev
    );

    showToast(`⚡ LIVE: ${book} ${chapter}:${verse} (${result.translation})${source === 'voice' ? ' — voice' : ''}`);
  };

  // Wire Global Broadcast Keyboard Hotkeys
  useBroadcastHotkeys({
    state,
    updateState,
    onShowToast: showToast,
    onSwitchTranslation: handleTranslationSwitch
  });

  // Voice detections: the words arrive a little at a time ("verse 1" just before "verse 17") and each lookup
  // takes its own time, so only the most recent detection may reach Preview / the screens
  const detectionSeqRef = useRef(0);
  const lastDetectionRef = useRef<{ key: string; at: number } | null>(null);
  const REPEAT_DETECTION_MS = 5000;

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
    // The same verse heard again while the preacher keeps talking: nothing new to look up
    const detectionKey = `${canonicalBook} ${detected.chapter}:${detected.verse} ${activeTranslation}`;
    const last = lastDetectionRef.current;
    if (last && last.key === detectionKey && Date.now() - last.at < REPEAT_DETECTION_MS) return;
    lastDetectionRef.current = { key: detectionKey, at: Date.now() };
    const detectionSeq = ++detectionSeqRef.current;
    if (detected.translation) {
      const explicitTr = detected.translation;
      updateState((prev) => ({ ...prev, selectedTranslation: supportedTranslationOr(explicitTr, prev.selectedTranslation) }));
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
    // Something newer was heard while this one was loading
    if (detectionSeq !== detectionSeqRef.current) return;

    if (result.source === 'not_found' || !result.text) {
      console.warn(`[RhemaVerse] Scripture citation not found: ${verseKey}`);
      showToast(`⚠️ Citation Not Found: ${result.error || verseKey}`);
      return;
    }

    const verifiedVerse = { ...verseFromResult(result), confidence: detected.isThematic ? 96 : 99 };
    addHeardVerse(verifiedVerse);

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
          translation: supportedTranslationOr(activeTranslation)
        },
        stagedVerse: null,
        isOnAir: true,
        isTextCleared: false,
        isBlackout: false
      }));
      if (detected.isThematic) {
        showToast(`✦ THEME AUTO-LIVE: "${detected.themeTitle}" ➔ ${verseKey} (${result.translation})`);
      } else {
        showToast(`⚡ AUTO-LIVE: ${verseKey} (${result.translation}) [Source: ${result.source}]`);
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
          translation: supportedTranslationOr(activeTranslation)
        }
      }));
      if (detected.isThematic) {
        showToast(`✦ THEME STAGED: "${detected.themeTitle}" ➔ ${verseKey} · Click Accept to Project`);
      } else {
        showToast(`🛡 DETECTED: ${verseKey} (${result.translation}) · [PRESS SPACE OR CLICK ACCEPT TO PROJECT]`);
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
    speechStatus,
    cloudUsesSelectedMic,
    speechLang,
    setSpeechLang,
    cleanFeed,
    setCleanFeed,
    deepgramApiKey,
    setDeepgramApiKey,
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
        } else if (freshRecall(prev.quickRecallList).length > 0) {
          return { ...prev, activeVerse: freshRecall(prev.quickRecallList)[0], isTextCleared: false, isBlackout: false, isOnAir: true };
        }
        return { ...prev, isTextCleared: false, isBlackout: false, isOnAir: true };
      });
      showToast('⚡ RESTORED SCRIPTURE (Pastor Voice Directive: "Bring it back")');
    },
    isContextEnabled: state.isContextEnabled
  });

  activeEngineRef.current = activeEngine;

  // Bible sources: drop unsafe cached verses, and tell the operator whenever a requested translation had
  // to be replaced (the shown verse is then labelled KJV)
  useEffect(() => {
    const removed = purgeUnsafeBibleCache();
    if (removed > 0) console.info(`[RhemaVerse] Removed ${removed} unsafe cached Bible entries`);
    return subscribeScriptureNotices((notice) => showToast(`📖 ${notice}`));
  }, []);

  // The verse in Preview and the one on screen are fetched ahead in the online quick translations (and the
  // ones in use), so switching translation is instant — and still works if the internet drops later
  const warmKeys = [state.stagedVerse, state.activeVerse]
    .filter((v): v is VerseItem => Boolean(v && !v.isSong && !v.isAnnouncement && !v.isRhapsody && !v.isGiving && getTranslation(v.translation)))
    .map((v) => `${v.book}|${v.chapter}|${v.translation}`)
    .join(';');
  useEffect(() => {
    if (!warmKeys) return;
    for (const key of warmKeys.split(';')) {
      const [book, chapter, translation] = key.split('|');
      void warmChapter(book, Number(chapter), [...QUICK_TRANSLATIONS, stateRef.current.selectedTranslation, translation]);
    }
  }, [warmKeys]);

  // While the hotkeys list is open, Esc closes it — caught before the console's Esc (blackout)
  useEffect(() => {
    if (!showHotkeysModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setShowHotkeysModal(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [showHotkeysModal]);

  // This window is a console: it answers screens that join the network (e.g. the pastor's laptop)
  useEffect(() => {
    setConsoleStateProvider(() => stateRef.current as unknown as Record<string, unknown>);
    return () => setConsoleStateProvider(null);
  }, []);

  // A captured broadcast only lives in this window: when it ends (Chrome's "Stop sharing", the tab closed,
  // or this console reloaded) the screens must stop expecting it
  useEffect(() => {
    const sync = () => {
      if (!getLiveFeed() && stateRef.current.liveFeed?.capturedAt) {
        updateState((prev) => ({ ...prev, liveFeed: { label: prev.liveFeed?.label ?? '', isOnAir: false, capturedAt: null } }));
      }
    };
    sync();
    return subscribeLiveFeed(sync);
  }, []);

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
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#f5f3ee] dark:bg-[#0a0c10] text-[#141926] dark:text-slate-100 font-sans relative transition-colors">
      {/* On-air video master clock + console sound (kept mounted across panel switches) */}
      <ProgramVideoPlayer state={state} updateState={updateState} onVideoEnded={onVideoEnded} />
      <AudioClipPlayer state={state} updateState={updateState} />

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
        speechStatus={speechStatus}
        cloudUsesSelectedMic={cloudUsesSelectedMic}
        speechLang={speechLang}
        onSetSpeechLang={setSpeechLang}
        cleanFeed={cleanFeed}
        onSetCleanFeed={setCleanFeed}
        deepgramApiKey={deepgramApiKey}
        onSetDeepgramApiKey={setDeepgramApiKey}
        onToggleMic={toggleMic}
        onOpenWelcome={() => setWelcomeMode('first-time')}
        onOpenUpdateModal={() => setShowUpdateModal(true)}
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
        <div className="flex-1 flex overflow-hidden min-w-0">
          {activeModule === 'bible' ? (
            <BibleLibraryPane state={state} updateState={updateState} onShowToast={showToast} />
          ) : activeModule === 'announcements' ? (
            <AnnouncementsStudioPane state={state} updateState={updateState} />
          ) : activeModule === 'lyrics' ? (
            <MusicStudioPane state={state} updateState={updateState} />
          ) : activeModule === 'rhapsody' ? (
            <RhapsodyStudioPane />
          ) : activeModule === 'media' ? (
            <MediaBoardPane />
          ) : activeModule === 'service' ? (
            <ServiceOrderPane state={state} updateState={updateState} onNavigateModule={setActiveModule} />
          ) : (
            <EnginePane
              state={state}
              updateState={updateState}
              onShowToast={showToast}
              heardVerses={heardVerses}
              onAddVerse={addHeardVerse}
              liveSegments={liveSegments}
              onClearTranscript={() => setLiveSegments([])}
            />
          )}
          {/* Preview + Program: the same column beside every workspace */}
          <div className="hidden md:flex w-[360px] lg:w-[400px] xl:w-[430px] 2xl:w-[480px] shrink-0 border-l border-slate-300 dark:border-slate-800/80 flex-col">
            <LiveOutputPane
              state={state}
              updateState={updateState}
              isListening={isListening}
              lastHeard={liveSegments[0]?.text}
              onSwitchTranslation={(code) => void handleTranslationSwitch(code)}
            />
          </div>
        </div>
      </div>

      {/* Bottom Template & Media Drawer */}
      <TemplateShelf state={state} updateState={updateState} />

      {/* Floating Action / Hotkey Toast Feedback (Top-Center) */}
      {toastMessage && (
        <div className="fixed top-14 left-1/2 transform -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-semibold text-xs shadow-2xl animate-fade-in max-w-[90vw] truncate" role="status">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hotkeys Cheatsheet Modal */}
      {showHotkeysModal && (
        // Fits any window: the header (with Close) stays put and the list scrolls; click outside or Esc closes it
        <div
          className="fixed inset-0 z-50 bg-black/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowHotkeysModal(false)}
          role="dialog"
          aria-label="Hotkeys"
        >
          <div
            className="w-full max-w-3xl max-h-[calc(100vh-2rem)] flex flex-col bg-[#fffdf9] dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 px-5 py-3 shrink-0 bg-[#fbfaf7] dark:bg-transparent">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold">
                <Keyboard className="w-5 h-5" />
                <span>Broadcast Studio Hotkeys</span>
              </div>
              <button
                onClick={() => setShowHotkeysModal(false)}
                className="text-stone-700 dark:text-slate-300 hover:text-[#141926] dark:hover:text-white text-xs font-semibold px-2.5 py-1 rounded bg-stone-200/80 dark:bg-slate-800 hover:bg-stone-300/80 dark:hover:bg-slate-700 cursor-pointer"
                title="Close (Esc)"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs p-5 overflow-y-auto min-h-0">
              <div className="flex justify-between p-2 rounded-lg bg-[#f5f2ea] dark:bg-slate-800/60 border border-stone-200/70 dark:border-transparent items-center">
                <span className="text-[#2c3344] dark:text-slate-300">Push to Live / Go Live</span>
                <kbd className="px-2 py-1 rounded bg-white dark:bg-slate-950 border border-stone-300/80 dark:border-slate-800 font-mono text-amber-700 dark:text-amber-400 font-bold">Spacebar</kbd>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-[#f5f2ea] dark:bg-slate-800/60 border border-stone-200/70 dark:border-transparent items-center">
                <span className="text-[#2c3344] dark:text-slate-300">Emergency Blackout</span>
                <kbd className="px-2 py-1 rounded bg-white dark:bg-slate-950 border border-stone-300/80 dark:border-slate-800 font-mono text-rose-600 dark:text-rose-400 font-bold">Escape</kbd>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-[#f5f2ea] dark:bg-slate-800/60 border border-stone-200/70 dark:border-transparent items-center">
                <span className="text-[#2c3344] dark:text-slate-300">Clear Text (Leave background live)</span>
                <kbd className="px-2 py-1 rounded bg-white dark:bg-slate-950 border border-stone-300/80 dark:border-slate-800 font-mono text-amber-700 dark:text-amber-400 font-bold">C</kbd>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-[#f5f2ea] dark:bg-slate-800/60 border border-stone-200/70 dark:border-transparent items-center">
                <span className="text-[#2c3344] dark:text-slate-300">Cover Projector Screen (last flier)</span>
                <kbd className="px-2 py-1 rounded bg-white dark:bg-slate-950 border border-stone-300/80 dark:border-slate-800 font-mono text-emerald-700 dark:text-emerald-400 font-bold">B</kbd>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-[#f5f2ea] dark:bg-slate-800/60 border border-stone-200/70 dark:border-transparent items-center">
                <span className="text-[#2c3344] dark:text-slate-300">Ribbon / Full-screen layout</span>
                <kbd className="px-2 py-1 rounded bg-white dark:bg-slate-950 border border-stone-300/80 dark:border-slate-800 font-mono text-amber-700 dark:text-amber-400 font-bold">L</kbd>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-[#f5f2ea] dark:bg-slate-800/60 border border-stone-200/70 dark:border-transparent items-center">
                <span className="text-[#2c3344] dark:text-slate-300">Next Verse / Previous Verse</span>
                <kbd className="px-2 py-1 rounded bg-white dark:bg-slate-950 border border-stone-300/80 dark:border-slate-800 font-mono text-sky-700 dark:text-sky-400 font-bold">→ / ←</kbd>
              </div>
              {Object.entries(TRANSLATION_HOTKEYS).map(([key, code]) => (
                <div key={key} className="flex justify-between p-2 rounded-lg bg-[#f5f2ea] dark:bg-slate-800/60 border border-stone-200/70 dark:border-transparent items-center">
                  <span className="text-[#2c3344] dark:text-slate-300">Switch to {code} ({getTranslation(code)?.name})</span>
                  <kbd className="px-2 py-1 rounded bg-white dark:bg-slate-950 border border-stone-300/80 dark:border-slate-800 font-mono text-amber-700 dark:text-amber-400 font-bold">{key}</kbd>
                </div>
              ))}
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

      {/* Desktop App Update Modal */}
      {desktopBridge &&
        appUpdate &&
        (appUpdate.status === 'downloading' || appUpdate.status === 'downloaded') && (
          <DesktopUpdateModal
            isOpen={showUpdateModal}
            update={appUpdate}
            onClose={handleCloseUpdateModal}
            onInstallNow={() => void desktopBridge.installUpdate()}
          />
        )}

      {/* Welcome / Launch Screen (first launch & per-session greeting) */}
      {welcomeMode && (
        <WelcomeScreen
          mode={welcomeMode}
          onSelectTheme={(next) => updateState({ theme: next })}
          onEnter={handleDismissWelcome}
        />
      )}
    </div>
  );
};
