import { useEffect, useState } from 'react';

/** Tracks `navigator.onLine` plus real browser online/offline events. */
export const useOnlineStatus = () => {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return online;
};

/**
 * Captures Android/Chrome's `beforeinstallprompt` event so the navbar can offer
 * an explicit "Install" button. iOS Safari never fires it — there the navbar
 * shows add-to-home-screen instructions instead.
 */
export const useInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installed, setInstalled] = useState(
    typeof window !== 'undefined' &&
    ((typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true)
  );

  useEffect(() => {
    const onBeforeInstall = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return choice?.outcome === 'accepted';
  };

  return { canInstall: Boolean(deferredPrompt), installed, promptInstall };
};

export const isIOS = () =>
  typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);

/**
 * Field pre-flight: surfaces a blocked or missing camera *before* the
 * tournament, so an official discovers it in the office rather than at the gate.
 * Read-only check — the stream is closed immediately.
 */
export const useCameraReadiness = () => {
  const [state, setState] = useState('checking'); // checking | ready | denied | unavailable

  useEffect(() => {
    let cancelled = false;
    let stream = null;

    const check = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) setState('unavailable');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!cancelled) setState('ready');
      } catch (err) {
        if (!cancelled) setState(err?.name === 'NotAllowedError' ? 'denied' : 'unavailable');
      } finally {
        stream?.getTracks().forEach((track) => track.stop());
      }
    };

    check();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return state;
};
