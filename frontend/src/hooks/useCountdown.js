import { useEffect, useRef, useState } from 'react';

/**
 * Server-authoritative countdown hook.
 * Computes remaining seconds from server `expiresAt` adjusted by `serverTime - clientTime`
 * so refreshing, backgrounding tabs, or tweaking client clocks cannot extend exam duration.
 */
export function useCountdown({ expiresAt, serverTime, enabled = true, onExpire }) {
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const expiredFiredRef = useRef(false);

  const computeRemaining = (expiryIso, offsetMs) => {
    if (!expiryIso) return 0;
    const expiryMs = new Date(expiryIso).getTime();
    const estimatedServerNow = Date.now() + offsetMs;
    const remainingMs = Math.max(0, expiryMs - estimatedServerNow);
    return Math.ceil(remainingMs / 1000);
  };

  const offsetMsRef = useRef(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    expiredFiredRef.current = false;
    if (!expiresAt) {
      setRemainingSeconds(0);
      return;
    }

    offsetMsRef.current = serverTime
      ? new Date(serverTime).getTime() - Date.now()
      : 0;

    const initial = computeRemaining(expiresAt, offsetMsRef.current);
    setRemainingSeconds(initial);

    if (initial <= 0 && enabled && !expiredFiredRef.current) {
      expiredFiredRef.current = true;
      onExpireRef.current?.();
      return;
    }

    if (!enabled) return;

    const interval = setInterval(() => {
      const next = computeRemaining(expiresAt, offsetMsRef.current);
      setRemainingSeconds(next);

      if (next <= 0 && !expiredFiredRef.current) {
        expiredFiredRef.current = true;
        clearInterval(interval);
        onExpireRef.current?.();
      }
    }, 250);

    return () => clearInterval(interval);
  }, [expiresAt, serverTime, enabled]);

  return {
    remainingSeconds,
    isUrgent: remainingSeconds > 0 && remainingSeconds < 120,
    isExpired: Boolean(expiresAt) && remainingSeconds <= 0,
  };
}
