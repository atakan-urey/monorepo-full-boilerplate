/**
 * Hooks Unit Tests
 */

import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useDebounce, useDebouncedCallback, useThrottledCallback } from '../hooks/useDebounce';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  useMediaQuery,
  useIsMobile,
  useIsDesktop,
  usePrefersDarkMode,
} from '../hooks/useMediaQuery';
import { useOnClickOutside, useOnClickOutsideMultiple } from '../hooks/useOnClickOutside';
import { useCopyToClipboard, useCopyToClipboardWithTimeout } from '../hooks/useCopyToClipboard';
import { createRef } from 'react';

describe('useDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should return initial value immediately', () => {
    const { result } = renderHook(() => useDebounce('hello', 500));
    expect(result.current).toBe('hello');
  });

  it('should debounce value changes', async () => {
    const { result, rerender } = renderHook(({ value, delay }) => useDebounce(value, delay), {
      initialProps: { value: 'hello', delay: 500 },
    });

    expect(result.current).toBe('hello');

    // Change value
    rerender({ value: 'world', delay: 500 });

    // Value should not change immediately
    expect(result.current).toBe('hello');

    // Advance timer
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Now value should be updated
    expect(result.current).toBe('world');
  });

  it('should reset timer on rapid changes', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 500), {
      initialProps: { value: 'a' },
    });

    rerender({ value: 'b' });
    act(() => {
      vi.advanceTimersByTime(200);
    });

    rerender({ value: 'c' });
    act(() => {
      vi.advanceTimersByTime(200);
    });

    // Still showing "a" because timer keeps resetting
    expect(result.current).toBe('a');

    // Wait full delay
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Now shows "c"
    expect(result.current).toBe('c');
  });
});

describe('useDebouncedCallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should debounce callback execution', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(callback, 500));

    // Call multiple times
    act(() => {
      result.current('a');
      result.current('b');
      result.current('c');
    });

    // Callback should not be called yet
    expect(callback).not.toHaveBeenCalled();

    // Advance timer
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Callback should be called once with last value
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('c');
  });

  it('should cleanup on unmount', () => {
    const callback = vi.fn();
    const { result, unmount } = renderHook(() => useDebouncedCallback(callback, 500));

    act(() => {
      result.current('test');
    });

    unmount();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Callback should not be called after unmount
    expect(callback).not.toHaveBeenCalled();
  });
});

describe('useThrottledCallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should execute immediately on first call', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useThrottledCallback(callback, 500));

    act(() => {
      result.current('first');
    });

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('first');
  });

  it('should throttle subsequent calls', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useThrottledCallback(callback, 500));

    act(() => {
      result.current('first');
      result.current('second');
      result.current('third');
    });

    // Only first call executed immediately
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('first');

    // Advance timer
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Last call should execute
    expect(callback).toHaveBeenCalledTimes(2);
    expect(callback).toHaveBeenLastCalledWith('third');
  });
});

describe('useLocalStorage', () => {
  // Create a proper mock store that persists values
  let store: Record<string, string> = {};
  const localStorageMock = {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };

  beforeEach(() => {
    store = {};
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
    localStorageMock.removeItem.mockClear();
    localStorageMock.clear.mockClear();
    Object.defineProperty(window, 'localStorage', { value: localStorageMock, writable: true });
  });

  it('should return initial value when localStorage is empty', () => {
    const { result } = renderHook(() => useLocalStorage('key', 'initial'));

    expect(result.current[0]).toBe('initial');
  });

  it('should return stored value from localStorage', () => {
    store['key'] = JSON.stringify('stored');

    const { result } = renderHook(() => useLocalStorage('key', 'initial'));

    expect(result.current[0]).toBe('stored');
  });

  it('should set value in localStorage', () => {
    const { result } = renderHook(() => useLocalStorage('key', 'initial'));

    act(() => {
      result.current[1]('new value');
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith('key', JSON.stringify('new value'));
    expect(result.current[0]).toBe('new value');
  });

  it('should support function updater', () => {
    store['count'] = JSON.stringify(5);

    const { result } = renderHook(() => useLocalStorage<number>('count', 0));

    act(() => {
      result.current[1]((prev) => prev + 1);
    });

    expect(result.current[0]).toBe(6);
  });

  it('should remove value from localStorage', () => {
    store['key'] = JSON.stringify('stored');

    const { result } = renderHook(() => useLocalStorage('key', 'initial'));

    act(() => {
      result.current[2](); // removeValue
    });

    expect(localStorageMock.removeItem).toHaveBeenCalledWith('key');
    expect(result.current[0]).toBe('initial');
  });

  it('should handle JSON parse errors', () => {
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    store['key'] = 'invalid json';

    const { result } = renderHook(() => useLocalStorage('key', 'fallback'));

    expect(result.current[0]).toBe('fallback');
    expect(consoleSpy).toHaveBeenCalled();

    consoleSpy.mockRestore();
  });

  it('should handle complex objects', () => {
    const initialValue = { name: 'John', age: 30 };

    const { result } = renderHook(() => useLocalStorage('user', initialValue));

    expect(result.current[0]).toEqual(initialValue);

    const newValue = { name: 'Jane', age: 25 };
    act(() => {
      result.current[1](newValue);
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith('user', JSON.stringify(newValue));
  });
});

describe('useMediaQuery', () => {
  let mockMatchMedia: ReturnType<typeof vi.fn>;
  let listeners: Map<string, (event: MediaQueryListEvent) => void>;

  beforeEach(() => {
    listeners = new Map();
    mockMatchMedia = vi.fn((query: string) => ({
      matches: query === '(min-width: 1024px)', // Desktop by default
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_, handler) => {
        listeners.set(query, handler);
      }),
      removeEventListener: vi.fn(() => {
        listeners.delete(query);
      }),
      dispatchEvent: vi.fn(),
    }));
    Object.defineProperty(window, 'matchMedia', { value: mockMatchMedia, writable: true });
  });

  it('should return initial match state', () => {
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'));
    expect(result.current).toBe(true);
  });

  it('should return false for non-matching query', () => {
    const { result } = renderHook(() => useMediaQuery('(max-width: 767px)'));
    expect(result.current).toBe(false);
  });

  it('should update when media query changes', () => {
    const { result, rerender } = renderHook(({ query }) => useMediaQuery(query), {
      initialProps: { query: '(min-width: 1024px)' },
    });

    expect(result.current).toBe(true);

    // Change to mobile query
    rerender({ query: '(max-width: 767px)' });
    expect(result.current).toBe(false);
  });

  it('useIsMobile should check mobile breakpoint', () => {
    mockMatchMedia.mockImplementation((query: string) => ({
      matches: query === '(max-width: 767px)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
  });

  it('useIsDesktop should check desktop breakpoint', () => {
    const { result } = renderHook(() => useIsDesktop());
    expect(result.current).toBe(true);
  });

  it('usePrefersDarkMode should check color scheme preference', () => {
    mockMatchMedia.mockImplementation((query: string) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { result } = renderHook(() => usePrefersDarkMode());
    expect(result.current).toBe(true);
  });
});

describe('useOnClickOutside', () => {
  it('should call handler when clicking outside', () => {
    const handler = vi.fn();
    const { result } = renderHook(() => useOnClickOutside<HTMLDivElement>(handler));

    // Simulate ref attached to a DOM element
    const element = document.createElement('div');
    (result.current as { current: HTMLDivElement | null }).current = element;
    document.body.appendChild(element);

    // Click outside
    const outsideEvent = new MouseEvent('mousedown', { bubbles: true });
    document.body.dispatchEvent(outsideEvent);

    expect(handler).toHaveBeenCalledTimes(1);

    document.body.removeChild(element);
  });

  it('should not call handler when clicking inside', () => {
    const handler = vi.fn();
    const { result } = renderHook(() => useOnClickOutside<HTMLDivElement>(handler));

    const element = document.createElement('div');
    (result.current as { current: HTMLDivElement | null }).current = element;
    document.body.appendChild(element);

    // Click inside the element
    const insideEvent = new MouseEvent('mousedown', { bubbles: true });
    element.dispatchEvent(insideEvent);

    expect(handler).not.toHaveBeenCalled();

    document.body.removeChild(element);
  });

  it('should handle touch events', () => {
    const handler = vi.fn();
    const { result } = renderHook(() => useOnClickOutside<HTMLDivElement>(handler));

    const element = document.createElement('div');
    (result.current as { current: HTMLDivElement | null }).current = element;
    document.body.appendChild(element);

    // Touch outside
    const touchEvent = new TouchEvent('touchstart', { bubbles: true });
    document.body.dispatchEvent(touchEvent);

    expect(handler).toHaveBeenCalledTimes(1);

    document.body.removeChild(element);
  });

  it('should cleanup on unmount', () => {
    const handler = vi.fn();
    const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');

    const { unmount } = renderHook(() => useOnClickOutside<HTMLDivElement>(handler));
    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('mousedown', expect.any(Function));
    expect(removeEventListenerSpy).toHaveBeenCalledWith('touchstart', expect.any(Function));

    removeEventListenerSpy.mockRestore();
  });
});

describe('useOnClickOutsideMultiple', () => {
  it('should not call handler when clicking inside any ref', () => {
    const handler = vi.fn();
    const ref1 = createRef<HTMLDivElement>();
    const ref2 = createRef<HTMLDivElement>();

    const element1 = document.createElement('div');
    const element2 = document.createElement('div');
    (ref1 as { current: HTMLDivElement }).current = element1;
    (ref2 as { current: HTMLDivElement }).current = element2;
    document.body.appendChild(element1);
    document.body.appendChild(element2);

    renderHook(() => useOnClickOutsideMultiple([ref1, ref2], handler));

    // Click inside first element
    const insideEvent = new MouseEvent('mousedown', { bubbles: true });
    element1.dispatchEvent(insideEvent);

    expect(handler).not.toHaveBeenCalled();

    document.body.removeChild(element1);
    document.body.removeChild(element2);
  });

  it('should call handler when clicking outside all refs', () => {
    const handler = vi.fn();
    const ref1 = createRef<HTMLDivElement>();
    const ref2 = createRef<HTMLDivElement>();

    const element1 = document.createElement('div');
    const element2 = document.createElement('div');
    (ref1 as { current: HTMLDivElement }).current = element1;
    (ref2 as { current: HTMLDivElement }).current = element2;
    document.body.appendChild(element1);
    document.body.appendChild(element2);

    renderHook(() => useOnClickOutsideMultiple([ref1, ref2], handler));

    // Click outside both elements
    const outsideEvent = new MouseEvent('mousedown', { bubbles: true });
    document.body.dispatchEvent(outsideEvent);

    expect(handler).toHaveBeenCalledTimes(1);

    document.body.removeChild(element1);
    document.body.removeChild(element2);
  });
});

describe('useCopyToClipboard', () => {
  const mockWriteText = vi.fn();

  beforeEach(() => {
    mockWriteText.mockClear();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: mockWriteText },
      writable: true,
    });
  });

  it('should copy text to clipboard', async () => {
    mockWriteText.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useCopyToClipboard());

    let success: boolean = false;
    await act(async () => {
      success = await result.current.copy('test text');
    });

    expect(success).toBe(true);
    expect(mockWriteText).toHaveBeenCalledWith('test text');
    expect(result.current.copiedText).toBe('test text');
  });

  it('should return false on copy failure', async () => {
    mockWriteText.mockRejectedValueOnce(new Error('Copy failed'));
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { result } = renderHook(() => useCopyToClipboard());

    let success: boolean = true;
    await act(async () => {
      success = await result.current.copy('test text');
    });

    expect(success).toBe(false);
    expect(result.current.copiedText).toBeNull();

    consoleSpy.mockRestore();
  });

  it('should reset copied text', async () => {
    mockWriteText.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useCopyToClipboard());

    await act(async () => {
      await result.current.copy('test text');
    });

    expect(result.current.copiedText).toBe('test text');

    act(() => {
      result.current.reset();
    });

    expect(result.current.copiedText).toBeNull();
  });

  it('should return false when clipboard not supported', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      writable: true,
    });
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { result } = renderHook(() => useCopyToClipboard());

    let success: boolean = true;
    await act(async () => {
      success = await result.current.copy('test text');
    });

    expect(success).toBe(false);

    consoleSpy.mockRestore();
  });
});

describe('useCopyToClipboardWithTimeout', () => {
  const mockWriteText = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    mockWriteText.mockClear();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: mockWriteText },
      writable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should set isCopied to true after copy', async () => {
    mockWriteText.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useCopyToClipboardWithTimeout(1000));

    await act(async () => {
      await result.current.copy('test text');
    });

    expect(result.current.isCopied).toBe(true);
    expect(result.current.copiedText).toBe('test text');
  });

  it('should reset isCopied after timeout', async () => {
    mockWriteText.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useCopyToClipboardWithTimeout(1000));

    await act(async () => {
      await result.current.copy('test text');
    });

    expect(result.current.isCopied).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.isCopied).toBe(false);
    expect(result.current.copiedText).toBeNull();
  });
});
