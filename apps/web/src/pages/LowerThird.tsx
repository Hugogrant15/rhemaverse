
import React from 'react';
import { useStudioState } from '../stores/studioStore';
import { LoveWorldRibbon } from '../components/LoveWorldRibbon';

export const LowerThird: React.FC = () => {
  const { state } = useStudioState();
  const { activeVerse, isBlackout, isTextCleared } = state;

  if (isBlackout || isTextCleared || !activeVerse) {
    return <div className="h-screen w-screen bg-transparent"></div>;
  }

  return (
    <div className="h-screen w-screen bg-transparent flex flex-col justify-end select-none">
      <LoveWorldRibbon verse={activeVerse} template={state.activeTemplate} />
    </div>
  );
};
