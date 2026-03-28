// Variants
export {
  fadeIn,
  fadeInUp,
  fadeInDown,
  fadeInLeft,
  fadeInRight,
  scaleIn,
  scaleInCenter,
  pop,
  slideUp,
  slideDown,
  slideLeft,
  slideRight,
  staggerContainer,
  staggerContainerFast,
  listItem,
  listItemScale,
  modalOverlay,
  modalContent,
  drawerLeft,
  drawerRight,
  buttonTap,
  buttonPulse,
  createFadeVariant,
  createSlideVariant,
} from './variants';

// Animated Components
export {
  FadeIn,
  FadeInUp,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  ScaleIn,
  SlideUp,
  SlideDown,
  SlideLeft,
  SlideRight,
  StaggeredList,
  AnimatedList,
  AnimatedPresenceWrapper,
  PageTransition,
} from './animated-components';

// Hooks
export {
  useAnimationOnView,
  useStaggerAnimation,
  useScrollAnimation,
  useReducedMotion,
} from './use-animation';

// Re-export commonly used framer-motion exports
export {
  motion,
  AnimatePresence,
  useAnimation,
  useInView,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
} from 'framer-motion';

export type { Variants, MotionProps } from 'framer-motion';
