import React from 'react';
import { ViewStyle, Pressable, PressableProps } from 'react-native';
import Animated, {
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
  SlideInLeft,
  SlideOutLeft,
  SlideInRight,
  SlideOutRight,
  ZoomIn,
  ZoomOut,
  Layout,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { staggerDelay } from './presets';

// ============================================
// Types
// ============================================

interface AnimatedContainerProps {
  children: React.ReactNode;
  style?: ViewStyle;
  /** Delay before animation starts (ms) */
  delay?: number;
  /** Animation duration (ms) */
  duration?: number;
  /** Enable layout animations */
  layout?: boolean;
}

// ============================================
// Animated View Wrapper
// ============================================

// Workaround for @types/react version mismatch with react-native-reanimated
// This is a known issue: https://github.com/software-mansion/react-native-reanimated/issues/4905
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const AnimatedView = Animated.View as any;

// ============================================
// Fade Components
// ============================================

export function AnimatedFadeIn({
  children,
  style,
  delay = 0,
  duration = 300,
  layout = false,
}: AnimatedContainerProps) {
  const layoutAnimation = layout ? Layout : undefined;
  return (
    <AnimatedView
      entering={FadeIn.delay(delay).duration(duration)}
      exiting={FadeOut.duration(200)}
      {...(layoutAnimation && { layout: layoutAnimation })}
      style={style}
    >
      {children}
    </AnimatedView>
  );
}

export function AnimatedFadeInUp({
  children,
  style,
  delay = 0,
  duration = 300,
  layout = false,
}: AnimatedContainerProps) {
  const layoutAnimation = layout ? Layout : undefined;
  return (
    <AnimatedView
      entering={FadeInUp.delay(delay).duration(duration)}
      exiting={FadeOutUp.duration(200)}
      {...(layoutAnimation && { layout: layoutAnimation })}
      style={style}
    >
      {children}
    </AnimatedView>
  );
}

export function AnimatedFadeInDown({
  children,
  style,
  delay = 0,
  duration = 300,
  layout = false,
}: AnimatedContainerProps) {
  const layoutAnimation = layout ? Layout : undefined;
  return (
    <AnimatedView
      entering={FadeInDown.delay(delay).duration(duration)}
      exiting={FadeOutDown.duration(200)}
      {...(layoutAnimation && { layout: layoutAnimation })}
      style={style}
    >
      {children}
    </AnimatedView>
  );
}

// ============================================
// Slide Components
// ============================================

export function AnimatedSlideUp({
  children,
  style,
  delay = 0,
  duration = 300,
  layout = false,
}: AnimatedContainerProps) {
  const layoutAnimation = layout ? Layout : undefined;
  return (
    <AnimatedView
      entering={SlideInUp.delay(delay).duration(duration)}
      exiting={SlideOutUp.duration(200)}
      {...(layoutAnimation && { layout: layoutAnimation })}
      style={style}
    >
      {children}
    </AnimatedView>
  );
}

export function AnimatedSlideDown({
  children,
  style,
  delay = 0,
  duration = 300,
  layout = false,
}: AnimatedContainerProps) {
  const layoutAnimation = layout ? Layout : undefined;
  return (
    <AnimatedView
      entering={SlideInDown.delay(delay).duration(duration)}
      exiting={SlideOutDown.duration(200)}
      {...(layoutAnimation && { layout: layoutAnimation })}
      style={style}
    >
      {children}
    </AnimatedView>
  );
}

export function AnimatedSlideLeft({
  children,
  style,
  delay = 0,
  duration = 300,
  layout = false,
}: AnimatedContainerProps) {
  const layoutAnimation = layout ? Layout : undefined;
  return (
    <AnimatedView
      entering={SlideInRight.delay(delay).duration(duration)}
      exiting={SlideOutLeft.duration(200)}
      {...(layoutAnimation && { layout: layoutAnimation })}
      style={style}
    >
      {children}
    </AnimatedView>
  );
}

export function AnimatedSlideRight({
  children,
  style,
  delay = 0,
  duration = 300,
  layout = false,
}: AnimatedContainerProps) {
  const layoutAnimation = layout ? Layout : undefined;
  return (
    <AnimatedView
      entering={SlideInLeft.delay(delay).duration(duration)}
      exiting={SlideOutRight.duration(200)}
      {...(layoutAnimation && { layout: layoutAnimation })}
      style={style}
    >
      {children}
    </AnimatedView>
  );
}

// ============================================
// Scale Components
// ============================================

export function AnimatedZoomIn({
  children,
  style,
  delay = 0,
  duration = 300,
  layout = false,
}: AnimatedContainerProps) {
  const layoutAnimation = layout ? Layout : undefined;
  return (
    <AnimatedView
      entering={ZoomIn.delay(delay).duration(duration)}
      exiting={ZoomOut.duration(200)}
      {...(layoutAnimation && { layout: layoutAnimation })}
      style={style}
    >
      {children}
    </AnimatedView>
  );
}

// ============================================
// Staggered List Components
// ============================================

interface StaggeredListProps {
  children: React.ReactNode[];
  style?: ViewStyle;
  /** Delay between each item (ms) */
  staggerMs?: number;
  /** Base duration for each item animation (ms) */
  duration?: number;
  /** Animation type */
  animationType?: 'fadeUp' | 'fadeIn' | 'slideUp' | 'slideLeft' | 'zoom';
}

/**
 * Animated list with staggered item animations
 *
 * @example
 * ```tsx
 * <StaggeredList animationType="fadeUp" staggerMs={100}>
 *   {items.map(item => (
 *     <ListItem key={item.id} item={item} />
 *   ))}
 * </StaggeredList>
 * ```
 */
export function StaggeredList({
  children,
  style,
  staggerMs = 50,
  duration = 300,
  animationType = 'fadeUp',
}: StaggeredListProps) {
  const getAnimation = (delay: number) => {
    switch (animationType) {
      case 'fadeIn':
        return FadeIn.delay(delay).duration(duration);
      case 'fadeUp':
        return FadeInUp.delay(delay).duration(duration);
      case 'slideUp':
        return SlideInUp.delay(delay).duration(duration);
      case 'slideLeft':
        return SlideInRight.delay(delay).duration(duration);
      case 'zoom':
        return ZoomIn.delay(delay).duration(duration);
      default:
        return FadeInUp.delay(delay).duration(duration);
    }
  };

  return (
    <AnimatedView style={style}>
      {React.Children.map(children, (child, index) => (
        <AnimatedView
          key={index}
          entering={getAnimation(staggerDelay(index, staggerMs))}
          exiting={FadeOut.duration(150)}
          layout={Layout}
        >
          {child}
        </AnimatedView>
      ))}
    </AnimatedView>
  );
}

// ============================================
// Animated Pressable
// ============================================

interface AnimatedPressableProps extends PressableProps {
  children: React.ReactNode;
  style?: ViewStyle;
  /** Scale when pressed (default: 0.95) */
  pressedScale?: number;
}

/**
 * Pressable with scale animation on press
 *
 * @example
 * ```tsx
 * <AnimatedPressable onPress={handlePress} pressedScale={0.9}>
 *   <Text>Press Me</Text>
 * </AnimatedPressable>
 * ```
 */
export function AnimatedPressable({
  children,
  style,
  pressedScale = 0.95,
  onPressIn,
  onPressOut,
  ...props
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPressIn={(e) => {
        scale.value = withSpring(pressedScale, { damping: 20, stiffness: 300 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, { damping: 20, stiffness: 300 });
        onPressOut?.(e);
      }}
      {...props}
    >
      <AnimatedView style={[style, animatedStyle]}>{children}</AnimatedView>
    </Pressable>
  );
}
