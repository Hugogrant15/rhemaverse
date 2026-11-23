
import React, { useState, useEffect } from 'react';
import { Dashboard } from './pages/Dashboard';
import { Projector } from './pages/Projector';
import { LowerThird } from './pages/LowerThird';
import { StageDisplay } from './pages/StageDisplay';
import { ErrorBoundary } from './components/ErrorBoundary';

export function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const onLocationChange = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', onLocationChange);
    return () => window.removeEventListener('popstate', onLocationChange);
  }, []);

  if (currentPath === '/projector') {
    return (
      <ErrorBoundary fallbackTitle="Auditorium Projector" isBroadcastView={true}>
        <Projector />
      </ErrorBoundary>
    );
  }
  if (currentPath === '/key') {
    return (
      <ErrorBoundary fallbackTitle="Switcher Key Output" isBroadcastView={true}>
        <Projector output="key" />
      </ErrorBoundary>
    );
  }
  if (currentPath === '/lower-third') {
    return (
      <ErrorBoundary fallbackTitle="Broadcast Lower-Third" isBroadcastView={true}>
        <LowerThird />
      </ErrorBoundary>
    );
  }
  if (currentPath === '/stage') {
    return (
      <ErrorBoundary fallbackTitle="Stage Confidence Display" isBroadcastView={true}>
        <StageDisplay />
      </ErrorBoundary>
    );
  }
  return (
    <ErrorBoundary fallbackTitle="RhemaVerse Studio Dashboard" isBroadcastView={false}>
      <Dashboard />
    </ErrorBoundary>
  );
}

export default App;
