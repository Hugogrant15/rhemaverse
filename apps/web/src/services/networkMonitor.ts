
import { useState, useEffect } from 'react';

export interface NetworkStatus {
  isOnline: boolean;
  mode: 'cloud-enhanced' | 'local-offline';
  latencyMs: number;
}

export function useNetworkMonitor() {
  const [status, setStatus] = useState<NetworkStatus>({
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    mode: (typeof navigator !== 'undefined' && navigator.onLine) ? 'cloud-enhanced' : 'local-offline',
    latencyMs: 4.15
  });

  useEffect(() => {
    const handleOnline = () => {
      setStatus({
        isOnline: true,
        mode: 'cloud-enhanced',
        latencyMs: 4.15
      });
    };

    const handleOffline = () => {
      setStatus({
        isOnline: false,
        mode: 'local-offline',
        latencyMs: 0.05
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return status;
}
