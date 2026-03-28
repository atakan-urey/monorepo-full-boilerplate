import { useCallback, useEffect } from 'react';
import {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { springConfigs, timingConfigs } from './presets';

// ============================================
// useFadeIn Hook
// ============================================

interface UseFadeInOptions {
  /** Initial opacity (default: 0) */
  initialOpacity?: number;
  /** Target opacity (default: 1) */
  targetOpacity?: number;
  /** Animation duration (ms) */
  duration?: number;
  /** Start animation immediately (default: true) */
  autoPlay?: boolean;
}

/**
 * Hook for fade in animation
 *
 * @example
 * ```tsx
 * function FadeInCard() {
 *   const { style, fadeIn, fadeOut, isVisible } = useFadeIn();
 *
 *   return (
 *     <Animated.View style={[styles.card, style]}>
 *       <Text>Animated Content</Text>
 *       <Button title="Toggle" onPress={() => isVisible ? fadeOut() : fadeIn()} />
 *     </Animated.View>
 *   );
 * }
 * ```
 */
export function useFadeIn(options: UseFadeInOptions = {}) {
  const { initialOpacity = 0, targetOpacity = 1, duration = 300, autoPlay = true } = options;

  const opacity = useSharedValue(autoPlay ? initialOpacity : targetOpacity);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const fadeIn = useCallback(() => {
    opacity.value = withTiming(targetOpacity, { duration });
  }, [opacity, targetOpacity, duration]);

  const fadeOut = useCallback(() => {
    opacity.value = withTiming(initialOpacity, { duration });
  }, [opacity, initialOpacity, duration]);

  useEffect(() => {
    if (autoPlay) {
      fadeIn();
    }
  }, [autoPlay, fadeIn]);

  return {
    style,
    opacity,
    fadeIn,
    fadeOut,
    isVisible: opacity.value === targetOpacity,
  };
}

// ============================================
// useSlideIn Hook
// ============================================

interface UseSlideInOptions {
  /** Slide direction */
  direction?: 'up' | 'down' | 'left' | 'right';
  /** Slide distance (pixels) */
  distance?: number;
  /** Use spring animation (default: true) */
  spring?: boolean;
  /** Start animation immediately (default: true) */
  autoPlay?: boolean;
}

/**
 * Hook for slide in/out animation
 *
 * @example
 * ```tsx
 * function SlideInCard() {
 *   const { style, slideIn, slideOut } = useSlideIn({ direction: 'up' });
 *
 *   return (
 *     <Animated.View style={[styles.card, style]}>
 *       <Text>Sliding Content</Text>
 *     </Animated.View>
 *   );
 * }
 * ```
 */
export function useSlideIn(options: UseSlideInOptions = {}) {
  const { direction = 'up', distance = 50, spring = true, autoPlay = true } = options;

  const progress = useSharedValue(autoPlay ? 0 : 1);

  const style = useAnimatedStyle(() => {
    const translate = interpolate(progress.value, [0, 1], [distance, 0], Extrapolation.CLAMP);

    const sign = direction === 'down' || direction === 'right' ? -1 : 1;
    const translateValue = translate * sign;

    // Use explicit transform based on direction to satisfy TypeScript
    const isVertical = direction === 'up' || direction === 'down';
    const transform = isVertical
      ? [{ translateY: translateValue }]
      : [{ translateX: translateValue }];

    return {
      opacity: progress.value,
      transform,
    };
  });

  const slideIn = useCallback(() => {
    if (spring) {
      progress.value = withSpring(1, springConfigs.gentle);
    } else {
      progress.value = withTiming(1, timingConfigs.normal);
    }
  }, [progress, spring]);

  const slideOut = useCallback(() => {
    if (spring) {
      progress.value = withSpring(0, springConfigs.gentle);
    } else {
      progress.value = withTiming(0, timingConfigs.fast);
    }
  }, [progress, spring]);

  useEffect(() => {
    if (autoPlay) {
      slideIn();
    }
  }, [autoPlay, slideIn]);

  return { style, progress, slideIn, slideOut };
}

// ============================================
// useScale Hook
// ============================================

interface UseScaleOptions {
  /** Initial scale (default: 0.8) */
  initialScale?: number;
  /** Target scale (default: 1) */
  targetScale?: number;
  /** Use spring animation (default: true) */
  spring?: boolean;
  /** Spring preset */
  springPreset?: keyof typeof springConfigs;
  /** Start animation immediately (default: true) */
  autoPlay?: boolean;
}

/**
 * Hook for scale animation
 *
 * @example
 * ```tsx
 * function ScalingButton() {
 *   const { style, scaleIn, scaleOut } = useScale();
 *
 *   return (
 *     <Animated.View style={[styles.button, style]}>
 *       <Text>Scaled Content</Text>
 *     </Animated.View>
 *   );
 * }
 * ```
 */
export function useScale(options: UseScaleOptions = {}) {
  const {
    initialScale = 0.8,
    targetScale = 1,
    spring = true,
    springPreset = 'bouncy',
    autoPlay = true,
  } = options;

  const scale = useSharedValue(autoPlay ? initialScale : targetScale);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const scaleIn = useCallback(() => {
    if (spring) {
      scale.value = withSpring(targetScale, springConfigs[springPreset]);
    } else {
      scale.value = withTiming(targetScale, timingConfigs.normal);
    }
  }, [scale, targetScale, spring, springPreset]);

  const scaleOut = useCallback(() => {
    if (spring) {
      scale.value = withSpring(initialScale, springConfigs[springPreset]);
    } else {
      scale.value = withTiming(initialScale, timingConfigs.fast);
    }
  }, [scale, initialScale, spring, springPreset]);

  useEffect(() => {
    if (autoPlay) {
      scaleIn();
    }
  }, [autoPlay, scaleIn]);

  return { style, scale, scaleIn, scaleOut };
}

// ============================================
// useShake Hook
// ============================================

interface UseShakeOptions {
  /** Shake intensity (pixels) */
  intensity?: number;
  /** Number of shakes */
  count?: number;
}

/**
 * Hook for shake animation (useful for error feedback)
 *
 * @example
 * ```tsx
 * function ShakingInput() {
 *   const { style, shake } = useShake();
 *
 *   const handleError = () => shake();
 *
 *   return (
 *     <Animated.View style={[styles.input, style]}>
 *       <TextInput />
 *     </Animated.View>
 *   );
 * }
 * ```
 */
export function useShake(options: UseShakeOptions = {}) {
  const { intensity = 10, count = 3 } = options;

  const translateX = useSharedValue(0);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const shake = useCallback(() => {
    const shakeSequence = [];
    for (let i = 0; i < count; i++) {
      shakeSequence.push(
        withTiming(-intensity, { duration: 50 }),
        withTiming(intensity, { duration: 50 }),
      );
    }
    shakeSequence.push(withTiming(0, { duration: 50 }));
    translateX.value = withSequence(...shakeSequence);
  }, [translateX, intensity, count]);

  return { style, shake, translateX };
}

// ============================================
// usePulse Hook
// ============================================

interface UsePulseOptions {
  /** Minimum scale (default: 1) */
  minScale?: number;
  /** Maximum scale (default: 1.1) */
  maxScale?: number;
  /** Pulse duration (ms) */
  duration?: number;
  /** Start pulsing immediately (default: false) */
  autoPlay?: boolean;
}

/**
 * Hook for pulse/breathing animation
 *
 * @example
 * ```tsx
 * function PulsingDot() {
 *   const { style, start, stop } = usePulse({ autoPlay: true });
 *
 *   return <Animated.View style={[styles.dot, style]} />;
 * }
 * ```
 */
export function usePulse(options: UsePulseOptions = {}) {
  const { minScale = 1, maxScale = 1.1, duration = 1000, autoPlay = false } = options;

  const scale = useSharedValue(minScale);
  const isAnimating = useSharedValue(autoPlay);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const start = useCallback(() => {
    isAnimating.value = true;
    scale.value = withRepeat(
      withSequence(
        withTiming(maxScale, { duration: duration / 2 }),
        withTiming(minScale, { duration: duration / 2 }),
      ),
      -1, // Infinite
      false, // Don't reverse
    );
  }, [scale, isAnimating, minScale, maxScale, duration]);

  const stop = useCallback(() => {
    isAnimating.value = false;
    scale.value = withTiming(minScale, { duration: 200 });
  }, [scale, isAnimating, minScale]);

  useEffect(() => {
    if (autoPlay) {
      start();
    }
    return () => {
      isAnimating.value = false;
    };
  }, [autoPlay, start, isAnimating]);

  return { style, scale, start, stop, isAnimating: isAnimating.value };
}
