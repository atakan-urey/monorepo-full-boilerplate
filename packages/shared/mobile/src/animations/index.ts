// Presets
export {
  enteringPresets,
  exitingPresets,
  animationCombinations,
  springConfigs,
  timingConfigs,
  createSpring,
  createTiming,
  staggerDelay,
} from './presets';

// Animated Components
export {
  AnimatedFadeIn,
  AnimatedFadeInUp,
  AnimatedFadeInDown,
  AnimatedSlideUp,
  AnimatedSlideDown,
  AnimatedSlideLeft,
  AnimatedSlideRight,
  AnimatedZoomIn,
  StaggeredList,
  AnimatedPressable,
} from './animated-components';

// Hooks
export { useFadeIn, useSlideIn, useScale, useShake, usePulse } from './hooks';

// Re-export commonly used Reanimated exports
export {
  // Core
  useSharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useAnimatedProps,
  useAnimatedScrollHandler,

  // Animations
  withSpring,
  withTiming,
  withDelay,
  withSequence,
  withRepeat,
  cancelAnimation,

  // Interpolation
  interpolate,
  interpolateColor,
  Extrapolation,

  // Entering/Exiting
  FadeIn,
  FadeOut,
  FadeInUp,
  FadeOutUp,
  FadeInDown,
  FadeOutDown,
  SlideInUp,
  SlideOutUp,
  SlideInDown,
  SlideOutDown,
  ZoomIn,
  ZoomOut,
  Layout,

  // Utils
  runOnJS,
  runOnUI,
} from 'react-native-reanimated';

export { default as Animated } from 'react-native-reanimated';
