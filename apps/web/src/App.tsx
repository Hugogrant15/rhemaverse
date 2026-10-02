
import React, { useState, useEffect } from 'react';
import { Dashboard } from './pages/Dashboard';
import { Projector } from './pages/Projector';
import { LowerThird } from './pages/LowerThird';
import { StageDisplay } from './pages/StageDisplay';

export function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const onLocationChange = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', onLocationChange);
    return () => window.removeEventListener('popstate', onLocationChange);
  }, []);

  if (currentPath === '/projector') return <Projector />;
  if (currentPath === '/lower-third') return <LowerThird />;
  if (currentPath === '/stage') return <StageDisplay />;
  return <Dashboard />;
}

export default App;
