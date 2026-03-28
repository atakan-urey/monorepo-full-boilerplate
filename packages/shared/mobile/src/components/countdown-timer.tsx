/**
 * Countdown Timer Component
 *
 * Render-prop based countdown timer for OTP resend, session timeouts, etc.
 */

import { useState, useEffect, useRef, useCallback } from 'react';

export interface CountdownRenderProps {
  /** Remaining seconds */
  remaining: number;
  /** Formatted string (e.g., "01:30") */
  formatted: string;
  /** Restart the countdown */
  restart: () => void;
  /** Whether the timer is active */
  isActive: boolean;
}

export interface CountdownTimerProps {
  /** Duration in seconds */
  duration: number;
  /** Called when countdown reaches zero */
  onComplete?: () => void;
  /** Display format: 'mm:ss' (default) or 'ss' */
  format?: 'mm:ss' | 'ss';
  /** Start counting immediately (default: true) */
  autoStart?: boolean;
  /** Render prop */
  children: (props: CountdownRenderProps) => React.ReactNode;
}

function formatTime(seconds: number, fmt: 'mm:ss' | 'ss'): string {
  if (fmt === 'ss') {
    return String(seconds);
  }

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * CountdownTimer - Render prop countdown component
 *
 * @example
 * ```tsx
 * <CountdownTimer duration={60} onComplete={() => setCanResend(true)}>
 *   {({ formatted, isActive, restart }) => (
 *     <View>
 *       {isActive ? (
 *         <Text>Resend in {formatted}</Text>
 *       ) : (
 *         <TouchableOpacity onPress={() => { resendOtp(); restart(); }}>
 *           <Text>Resend Code</Text>
 *         </TouchableOpacity>
 *       )}
 *     </View>
 *   )}
 * </CountdownTimer>
 * ```
 */
export function CountdownTimer({
  duration,
  onComplete,
  format = 'mm:ss',
  autoStart = true,
  children,
}: CountdownTimerProps) {
  const [remaining, setRemaining] = useState(autoStart ? duration : 0);
  const [isActive, setIsActive] = useState(autoStart);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    setRemaining(duration);
    setIsActive(true);
  }, [duration, clearTimer]);

  const hasRemaining = remaining > 0;

  useEffect(() => {
    if (!isActive || !hasRemaining) return;

    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearTimer();
          setIsActive(false);
          onCompleteRef.current?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return clearTimer;
  }, [isActive, hasRemaining, clearTimer]);

  // Cleanup on unmount
  useEffect(() => clearTimer, [clearTimer]);

  return (
    <>
      {children({
        remaining,
        formatted: formatTime(remaining, format),
        restart: startTimer,
        isActive,
      })}
    </>
  );
}
