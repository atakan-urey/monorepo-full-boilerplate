import {
  FadeIn,
  FadeOut,
  FadeInUp,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeOutUp,
  FadeOutDown,
  FadeOutLeft,
  FadeOutRight,
  SlideInUp,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  SlideOutUp,
  SlideOutDown,
  SlideOutLeft,
  SlideOutRight,
  ZoomIn,
  ZoomOut,
  BounceIn,
  BounceOut,
  FlipInEasyX,
  FlipOutEasyX,
  FlipInEasyY,
  FlipOutEasyY,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';

// ============================================
// Entering Animation Presets
// ============================================

export const enteringPresets = {
  // Fade animations
  fadeIn: FadeIn.duration(300),
  fadeInUp: FadeInUp.duration(300),
  fadeInDown: FadeInDown.duration(300),
  fadeInLeft: FadeInLeft.duration(300),
  fadeInRight: FadeInRight.duration(300),

  // Slide animations
  slideInUp: SlideInUp.duration(300),
  slideInDown: SlideInDown.duration(300),
  slideInLeft: SlideInLeft.duration(300),
  slideInRight: SlideInRight.duration(300),

  // Spring animations
  springFadeIn: FadeIn.springify().damping(20),
  springSlideUp: SlideInUp.springify().damping(20),
  springSlideDown: SlideInDown.springify().damping(20),

  // Zoom animations
  zoomIn: ZoomIn.duration(300),
  bounceIn: BounceIn.duration(500),

  // Flip animations
  flipInX: FlipInEasyX.duration(400),
  flipInY: FlipInEasyY.duration(400),
} as const;

// ============================================
// Exiting Animation Presets
// ============================================

export const exitingPresets = {
  // Fade animations
  fadeOut: FadeOut.duration(200),
  fadeOutUp: FadeOutUp.duration(200),
  fadeOutDown: FadeOutDown.duration(200),
  fadeOutLeft: FadeOutLeft.duration(200),
  fadeOutRight: FadeOutRight.duration(200),

  // Slide animations
  slideOutUp: SlideOutUp.duration(200),
  slideOutDown: SlideOutDown.duration(200),
  slideOutLeft: SlideOutLeft.duration(200),
  slideOutRight: SlideOutRight.duration(200),

  // Spring animations
  springFadeOut: FadeOut.springify().damping(20),
  springSlideOutUp: SlideOutUp.springify().damping(20),
  springSlideOutDown: SlideOutDown.springify().damping(20),

  // Zoom animations
  zoomOut: ZoomOut.duration(200),
  bounceOut: BounceOut.duration(400),

  // Flip animations
  flipOutX: FlipOutEasyX.duration(400),
  flipOutY: FlipOutEasyY.duration(400),
} as const;

// ============================================
// Animation Combinations
// ============================================

export const animationCombinations = {
  fadeUp: {
    entering: enteringPresets.fadeInUp,
    exiting: exitingPresets.fadeOutUp,
  },
  fadeDown: {
    entering: enteringPresets.fadeInDown,
    exiting: exitingPresets.fadeOutDown,
  },
  slideUp: {
    entering: enteringPresets.slideInUp,
    exiting: exitingPresets.slideOutUp,
  },
  slideDown: {
    entering: enteringPresets.slideInDown,
    exiting: exitingPresets.slideOutDown,
  },
  slideLeft: {
    entering: enteringPresets.slideInRight,
    exiting: exitingPresets.slideOutLeft,
  },
  slideRight: {
    entering: enteringPresets.slideInLeft,
    exiting: exitingPresets.slideOutRight,
  },
  springUp: {
    entering: enteringPresets.springSlideUp,
    exiting: exitingPresets.springSlideOutUp,
  },
  zoom: {
    entering: enteringPresets.zoomIn,
    exiting: exitingPresets.zoomOut,
  },
  bounce: {
    entering: enteringPresets.bounceIn,
    exiting: exitingPresets.bounceOut,
  },
} as const;

// ============================================
// Spring Config Presets
// ============================================

export const springConfigs = {
  gentle: { damping: 20, stiffness: 100 },
  bouncy: { damping: 10, stiffness: 200 },
  stiff: { damping: 30, stiffness: 300 },
  slow: { damping: 20, stiffness: 50 },
  fast: { damping: 15, stiffness: 400 },
} as const;

// ============================================
// Timing Config Presets
// ============================================

export const timingConfigs = {
  fast: { duration: 150, easing: Easing.ease },
  normal: { duration: 300, easing: Easing.ease },
  slow: { duration: 500, easing: Easing.ease },
  linear: { duration: 300, easing: Easing.linear },
  easeIn: { duration: 300, easing: Easing.in(Easing.ease) },
  easeOut: { duration: 300, easing: Easing.out(Easing.ease) },
  easeInOut: { duration: 300, easing: Easing.inOut(Easing.ease) },
} as const;

// ============================================
// Helper Functions
// ============================================

/**
 * Create a spring animation with preset config
 */
export function createSpring(toValue: number, preset: keyof typeof springConfigs = 'gentle') {
  return withSpring(toValue, springConfigs[preset]);
}

/**
 * Create a timing animation with preset config
 */
export function createTiming(toValue: number, preset: keyof typeof timingConfigs = 'normal') {
  return withTiming(toValue, timingConfigs[preset]);
}

/**
 * Create staggered delay for list items
 */
export function staggerDelay(index: number, delayMs: number = 50): number {
  return index * delayMs;
}
