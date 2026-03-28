import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { ToastProvider, useToast } from '../contexts/toast-context';

describe('ToastProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('toast', () => {
    it('should add a toast', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.toast({ title: 'Test Toast' });
      });

      expect(result.current.toasts).toHaveLength(1);
      expect(result.current.toasts[0].title).toBe('Test Toast');
    });

    it('should return toast id', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      let id: string;
      act(() => {
        id = result.current.toast({ title: 'Test' });
      });

      expect(id!).toBeDefined();
      expect(id!).toContain('toast-');
    });

    it('should add toast with all options', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      const actionFn = vi.fn();

      act(() => {
        result.current.toast({
          title: 'Title',
          description: 'Description',
          variant: 'success',
          duration: 3000,
          action: { label: 'Undo', onClick: actionFn },
        });
      });

      const toast = result.current.toasts[0];
      expect(toast.title).toBe('Title');
      expect(toast.description).toBe('Description');
      expect(toast.variant).toBe('success');
      expect(toast.duration).toBe(3000);
      expect(toast.action?.label).toBe('Undo');
    });

    it('should use default duration', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.toast({ title: 'Test' });
      });

      expect(result.current.toasts[0].duration).toBe(5000);
    });

    it('should auto-dismiss after duration', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.toast({ title: 'Test', duration: 1000 });
      });

      expect(result.current.toasts).toHaveLength(1);

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(result.current.toasts).toHaveLength(0);
    });

    it('should not auto-dismiss when duration is 0', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.toast({ title: 'Test', duration: 0 });
      });

      act(() => {
        vi.advanceTimersByTime(10000);
      });

      expect(result.current.toasts).toHaveLength(1);
    });
  });

  describe('success', () => {
    it('should add success toast', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.success('Success!');
      });

      expect(result.current.toasts[0].variant).toBe('success');
      expect(result.current.toasts[0].title).toBe('Success!');
    });

    it('should add success toast with description', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.success('Success!', 'Details here');
      });

      expect(result.current.toasts[0].description).toBe('Details here');
    });
  });

  describe('error', () => {
    it('should add error toast', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.error('Error!');
      });

      expect(result.current.toasts[0].variant).toBe('error');
      expect(result.current.toasts[0].title).toBe('Error!');
    });

    it('should add error toast with description', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.error('Error!', 'Something went wrong');
      });

      expect(result.current.toasts[0].description).toBe('Something went wrong');
    });
  });

  describe('warning', () => {
    it('should add warning toast', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.warning('Warning!');
      });

      expect(result.current.toasts[0].variant).toBe('warning');
    });
  });

  describe('info', () => {
    it('should add info toast', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.info('Info');
      });

      expect(result.current.toasts[0].variant).toBe('info');
    });
  });

  describe('dismiss', () => {
    it('should dismiss a specific toast', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      let id: string;
      act(() => {
        id = result.current.toast({ title: 'Toast 1' });
        result.current.toast({ title: 'Toast 2' });
      });

      expect(result.current.toasts).toHaveLength(2);

      act(() => {
        result.current.dismiss(id!);
      });

      expect(result.current.toasts).toHaveLength(1);
      expect(result.current.toasts[0].title).toBe('Toast 2');
    });

    it('should handle dismissing non-existent toast', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.toast({ title: 'Test' });
      });

      act(() => {
        result.current.dismiss('non-existent-id');
      });

      expect(result.current.toasts).toHaveLength(1);
    });
  });

  describe('dismissAll', () => {
    it('should dismiss all toasts', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        result.current.toast({ title: 'Toast 1' });
        result.current.toast({ title: 'Toast 2' });
        result.current.toast({ title: 'Toast 3' });
      });

      expect(result.current.toasts).toHaveLength(3);

      act(() => {
        result.current.dismissAll();
      });

      expect(result.current.toasts).toHaveLength(0);
    });
  });

  describe('maxToasts', () => {
    it('should limit number of toasts', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider maxToasts={2}>{children}</ToastProvider>,
      });

      act(() => {
        result.current.toast({ title: 'Toast 1' });
        result.current.toast({ title: 'Toast 2' });
        result.current.toast({ title: 'Toast 3' });
      });

      expect(result.current.toasts).toHaveLength(2);
      expect(result.current.toasts[0].title).toBe('Toast 2');
      expect(result.current.toasts[1].title).toBe('Toast 3');
    });

    it('should use default maxToasts of 5', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      act(() => {
        for (let i = 0; i < 7; i++) {
          result.current.toast({ title: `Toast ${i}` });
        }
      });

      expect(result.current.toasts).toHaveLength(5);
    });
  });

  describe('unique ids', () => {
    it('should generate unique ids for each toast', () => {
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
      });

      const ids: string[] = [];
      act(() => {
        ids.push(result.current.toast({ title: 'Toast 1' }));
        ids.push(result.current.toast({ title: 'Toast 2' }));
        ids.push(result.current.toast({ title: 'Toast 3' }));
      });

      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(3);
    });
  });
});

describe('useToast', () => {
  it('should throw error when used outside ToastProvider', () => {
    expect(() => {
      renderHook(() => useToast());
    }).toThrow('useToast must be used within a ToastProvider');
  });
});
