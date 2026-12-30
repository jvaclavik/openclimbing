import { useEffect } from 'react';

/** Keeps the screen on while mounted (if the browser supports it). */
export const useWakeLock = () => {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let released = false;

    // the browser drops the lock whenever the page gets hidden
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const newLock = await navigator.wakeLock?.request('screen');
        if (released) newLock?.release();
        else lock = newLock;
      } catch {
        // eg. low battery, navigation works without it
      }
    };

    acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', acquire);
      lock?.release().catch(() => {});
    };
  }, []);
};
