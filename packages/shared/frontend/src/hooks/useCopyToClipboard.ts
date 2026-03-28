'use client';

import { useState, useCallback } from 'react';

interface CopyToClipboardResult {
  copiedText: string | null;
  copy: (text: string) => Promise<boolean>;
  reset: () => void;
}

/**
 * Copy text to clipboard
 */
export function useCopyToClipboard(): CopyToClipboardResult {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const copy = useCallback(async (text: string): Promise<boolean> => {
    if (!navigator?.clipboard) {
      console.warn('Clipboard not supported');
      return false;
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      return true;
    } catch (error) {
      console.warn('Copy failed', error);
      setCopiedText(null);
      return false;
    }
  }, []);

  const reset = useCallback(() => {
    setCopiedText(null);
  }, []);

  return { copiedText, copy, reset };
}

/**
 * Copy text to clipboard with timeout reset
 */
export function useCopyToClipboardWithTimeout(
  timeout: number = 2000,
): CopyToClipboardResult & { isCopied: boolean } {
  const { copiedText, copy: baseCopy, reset } = useCopyToClipboard();
  const [isCopied, setIsCopied] = useState(false);

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      const success = await baseCopy(text);
      if (success) {
        setIsCopied(true);
        setTimeout(() => {
          setIsCopied(false);
          reset();
        }, timeout);
      }
      return success;
    },
    [baseCopy, reset, timeout],
  );

  return { copiedText, copy, reset, isCopied };
}
