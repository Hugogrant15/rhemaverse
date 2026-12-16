
import React, { useEffect } from 'react';
import { useStudioState } from '../stores/studioStore';
import { LoveWorldRibbon } from '../components/LoveWorldRibbon';
import { ScreenTransition } from '../components/ScreenTransition';
import { DEFAULT_TRANSITION } from '../data/transitions';

export const LowerThird: React.FC = () => {
  const { state } = useStudioState();
  const { activeVerse, isBlackout, isTextCleared } = state;

  // OBS / vMix key this page over the camera feed, so the page itself must be see-through.
  // index.html gives <body> a dark background class, which beats OBS's own `body { background: transparent }`
  // (class selector outranks element selector), so override it inline for this route only.
  useEffect(() => {
    const { body, documentElement } = document;
    const previous = [body.style.backgroundColor, documentElement.style.backgroundColor];
    body.style.backgroundColor = 'transparent';
    documentElement.style.backgroundColor = 'transparent';
    return () => {
      body.style.backgroundColor = previous[0];
      documentElement.style.backgroundColor = previous[1];
    };
  }, []);

  const show = !isBlackout && !isTextCleared && Boolean(activeVerse);
  const contentKey = show ? `${activeVerse.id}|${activeVerse.translation}` : 'none';
  const isOverflowPlate = Boolean(
    show &&
      activeVerse &&
      ((activeVerse.isGiving && activeVerse.givingAccount && activeVerse.givingAccount.style !== 'band') ||
        (activeVerse.isChoirIntro && activeVerse.choirIntro))
  );

  return (
    <div className="h-screen w-screen bg-transparent flex flex-col justify-end select-none">
      <ScreenTransition
        contentKey={contentKey}
        settings={state.transition ?? DEFAULT_TRANSITION}
        className={`w-full shrink-0 ${isOverflowPlate ? 'overflow-visible' : 'overflow-hidden'} ${state.ribbonHeight === '35%' ? 'h-[35vh]' : 'h-[30vh]'}`}
        layerClassName="flex flex-col justify-end"
      >
        {show && <LoveWorldRibbon verse={activeVerse} template={state.activeTemplate} />}
      </ScreenTransition>
    </div>
  );
};
