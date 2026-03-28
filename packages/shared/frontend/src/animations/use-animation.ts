'use client';

import { useAnimation, useInView } from 'framer-motion';
import { useEffect, useRef, RefObject } from 'react';

// AnimationControls type from framer-motion (exported differently in v12)
type AnimationControls = ReturnType<typeof useAnimation>;

// ============================================
// useAnimationOnView Hook
// ============================================

interface UseAnimationOnViewOptions {
  /** Trigger animation only once (default: true) */
  once?: boolean;
  /** Amount of element visible before triggering (0-1) */
  amount?: number | 'some' | 'all';
  /** Root margin for intersection observer */
  margin?:
    | `${number}${'px' | '%'}`
    | `${number}${'px' | '%'} ${number}${'px' | '%'}`
    | `${number}${'px' | '%'} ${number}${'px' | '%'} ${number}${'px' | '%'}`
    | `${number}${'px' | '%'} ${number}${'px' | '%'} ${number}${'px' | '%'} ${number}${'px' | '%'}`;
}

interface UseAnimationOnViewReturn {
  ref: RefObject<HTMLDivElement | null>;
  controls: AnimationControls;
  inView: boolean;
}

/**
 * Hook to trigger animations when element enters viewport
 *
 * @example
 * ```tsx
 * import { useAnimationOnView } from '@boilerplate/shared-frontend/animations';
 * import { motion } from 'framer-motion';
 *
 * function MyComponent() {
 *   const { ref, controls, inView } = useAnimationOnView();
 *
 *   return (
 *     <motion.div
 *       ref={ref}
 *       animate={controls}
 *       initial={{ opacity: 0, y: 50 }}
 *       variants={{
 *         visible: { opacity: 1, y: 0 },
 *       }}
 *     >
 *       Content
 *     </motion.div>
 *   );
 * }
 * ```
 */
export function useAnimationOnView({
  once = true,
  amount = 0.3,
  margin = '0px',
}: UseAnimationOnViewOptions = {}): UseAnimationOnViewReturn {
  const controls = useAnimation();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, amount, margin });

  useEffect(() => {
    if (inView) {
      controls.start('visible');
    } else if (!once) {
      controls.start('hidden');
    }
  }, [controls, inView, once]);

  return { ref, controls, inView };
}

// ============================================
// useStaggerAnimation Hook
// ============================================

interface UseStaggerAnimationOptions {
  /** Delay between each item */
  staggerDelay?: number;
  /** Initial delay before animation starts */
  initialDelay?: number;
  /** Trigger only once */
  once?: boolean;
}

interface UseStaggerAnimationReturn {
  ref: RefObject<HTMLDivElement | null>;
  controls: AnimationControls;
  inView: boolean;
  getItemDelay: (index: number) => number;
}

/**
 * Hook for staggered animations on multiple items
 *
 * @example
 * ```tsx
 * const { ref, controls, getItemDelay } = useStaggerAnimation();
 *
 * return (
 *   <div ref={ref}>
 *     {items.map((item, i) => (
 *       <motion.div
 *         animate={controls}
 *         initial={{ opacity: 0, y: 20 }}
 *         variants={{
 *           visible: {
 *             opacity: 1,
 *             y: 0,
 *             transition: { delay: getItemDelay(i) }
 *           }
 *         }}
 *       >
 *         {item}
 *       </motion.div>
 *     ))}
 *   </div>
 * );
 * ```
 */
export function useStaggerAnimation({
  staggerDelay = 0.1,
  initialDelay = 0,
  once = true,
}: UseStaggerAnimationOptions = {}): UseStaggerAnimationReturn {
  const { ref, controls, inView } = useAnimationOnView({ once });

  const getItemDelay = (index: number): number => {
    return initialDelay + index * staggerDelay;
  };

  return { ref, controls, inView, getItemDelay };
}

// ============================================
// useScrollAnimation Hook
// ============================================

interface UseScrollAnimationOptions {
  /** Start animation at this scroll position (0-1) */
  start?: number;
  /** End animation at this scroll position (0-1) */
  end?: number;
}

interface UseScrollAnimationReturn {
  ref: RefObject<HTMLDivElement | null>;
  scrollProgress: number;
}

/**
 * Hook for scroll-linked animations
 *
 * @example
 * ```tsx
 * const { ref, scrollProgress } = useScrollAnimation();
 *
 * return (
 *   <div ref={ref}>
 *     <motion.div
 *       style={{
 *         opacity: scrollProgress,
 *         transform: `translateY(${(1 - scrollProgress) * 50}px)`
 *       }}
 *     >
 *       Content
 *     </motion.div>
 *   </div>
 * );
 * ```
 */
export function useScrollAnimation({
  start = 0,
  end = 1,
}: UseScrollAnimationOptions = {}): UseScrollAnimationReturn {
  const ref = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleScroll = () => {
      const rect = element.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      // Calculate how much of the element is visible
      const elementTop = rect.top;
      const elementHeight = rect.height;

      // Progress from 0 (element just entered) to 1 (element just left)
      const rawProgress = (windowHeight - elementTop) / (windowHeight + elementHeight);

      // Clamp and map to start/end range
      const clampedProgress = Math.max(0, Math.min(1, rawProgress));
      const mappedProgress = (clampedProgress - start) / (end - start);
      const finalProgress = Math.max(0, Math.min(1, mappedProgress));

      setScrollProgress(finalProgress);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial check

    return () => window.removeEventListener('scroll', handleScroll);
  }, [start, end]);

  return { ref, scrollProgress };
}

// Need to import useState for useScrollAnimation
import { useState } from 'react';

// ============================================
// useReducedMotion Hook
// ============================================

/**
 * Hook to detect if user prefers reduced motion
 *
 * @example
 * ```tsx
 * const prefersReducedMotion = useReducedMotion();
 *
 * return (
 *   <motion.div
 *     animate={{ opacity: 1 }}
 *     transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
 *   >
 *     Content
 *   </motion.div>
 * );
 * ```
 */
export function useReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReducedMotion;
}
