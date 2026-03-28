/**
 * React Native Reanimated Mock for Jest
 */

const createMockAnimation = (name: string) => ({
  duration: jest.fn().mockReturnThis(),
  springify: jest.fn().mockReturnThis(),
  damping: jest.fn().mockReturnThis(),
  stiffness: jest.fn().mockReturnThis(),
  mass: jest.fn().mockReturnThis(),
  name,
});

// Entering animations
export const FadeIn = createMockAnimation('FadeIn');
export const FadeOut = createMockAnimation('FadeOut');
export const FadeInUp = createMockAnimation('FadeInUp');
export const FadeInDown = createMockAnimation('FadeInDown');
export const FadeInLeft = createMockAnimation('FadeInLeft');
export const FadeInRight = createMockAnimation('FadeInRight');
export const FadeOutUp = createMockAnimation('FadeOutUp');
export const FadeOutDown = createMockAnimation('FadeOutDown');
export const FadeOutLeft = createMockAnimation('FadeOutLeft');
export const FadeOutRight = createMockAnimation('FadeOutRight');

// Slide animations
export const SlideInUp = createMockAnimation('SlideInUp');
export const SlideInDown = createMockAnimation('SlideInDown');
export const SlideInLeft = createMockAnimation('SlideInLeft');
export const SlideInRight = createMockAnimation('SlideInRight');
export const SlideOutUp = createMockAnimation('SlideOutUp');
export const SlideOutDown = createMockAnimation('SlideOutDown');
export const SlideOutLeft = createMockAnimation('SlideOutLeft');
export const SlideOutRight = createMockAnimation('SlideOutRight');

// Zoom animations
export const ZoomIn = createMockAnimation('ZoomIn');
export const ZoomOut = createMockAnimation('ZoomOut');

// Bounce animations
export const BounceIn = createMockAnimation('BounceIn');
export const BounceOut = createMockAnimation('BounceOut');

// Flip animations
export const FlipInEasyX = createMockAnimation('FlipInEasyX');
export const FlipOutEasyX = createMockAnimation('FlipOutEasyX');
export const FlipInEasyY = createMockAnimation('FlipInEasyY');
export const FlipOutEasyY = createMockAnimation('FlipOutEasyY');

// Shared values and animations
export const useSharedValue = jest.fn((initialValue) => ({
  value: initialValue,
}));

export const useAnimatedStyle = jest.fn(() => ({}));

export const withSpring = jest.fn((toValue, _config) => toValue);
export const withTiming = jest.fn((toValue, _config) => toValue);
export const withDecay = jest.fn((_config) => 0);
export const withDelay = jest.fn((_delay, animation) => animation);
export const withSequence = jest.fn((...animations) => animations[0]);
export const withRepeat = jest.fn((animation, _numberOfReps) => animation);

export const Easing = {
  linear: jest.fn(() => (t: number) => t),
  ease: jest.fn(() => (t: number) => t),
  quad: jest.fn(() => (t: number) => t),
  cubic: jest.fn(() => (t: number) => t),
  in: jest.fn((easing) => easing),
  out: jest.fn((easing) => easing),
  inOut: jest.fn((easing) => easing),
};

export default {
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
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDecay,
  withDelay,
  withSequence,
  withRepeat,
  Easing,
};
