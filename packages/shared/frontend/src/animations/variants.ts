import type { Variants, Easing } from 'framer-motion';

// ============================================
// Fade Variants
// ============================================

export const fadeIn: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

export const fadeInUp: Variants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 20 },
};

export const fadeInDown: Variants = {
  initial: { opacity: 0, y: -20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

export const fadeInLeft: Variants = {
  initial: { opacity: 0, x: -20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
};

export const fadeInRight: Variants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 20 },
};

// ============================================
// Scale Variants
// ============================================

export const scaleIn: Variants = {
  initial: { opacity: 0, scale: 0.9 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.9 },
};

export const scaleInCenter: Variants = {
  initial: { opacity: 0, scale: 0 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0 },
};

export const pop: Variants = {
  initial: { scale: 0.8, opacity: 0 },
  animate: {
    scale: 1,
    opacity: 1,
    transition: { type: 'spring', stiffness: 500, damping: 25 },
  },
  exit: { scale: 0.8, opacity: 0 },
};

// ============================================
// Slide Variants
// ============================================

export const slideUp: Variants = {
  initial: { y: '100%' },
  animate: { y: 0 },
  exit: { y: '100%' },
};

export const slideDown: Variants = {
  initial: { y: '-100%' },
  animate: { y: 0 },
  exit: { y: '-100%' },
};

export const slideLeft: Variants = {
  initial: { x: '100%' },
  animate: { x: 0 },
  exit: { x: '100%' },
};

export const slideRight: Variants = {
  initial: { x: '-100%' },
  animate: { x: 0 },
  exit: { x: '-100%' },
};

// ============================================
// Container Variants (for stagger children)
// ============================================

export const staggerContainer: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
  exit: {
    transition: {
      staggerChildren: 0.05,
      staggerDirection: -1,
    },
  },
};

export const staggerContainerFast: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.05,
    },
  },
  exit: {
    transition: {
      staggerChildren: 0.02,
      staggerDirection: -1,
    },
  },
};

// ============================================
// List Item Variants
// ============================================

export const listItem: Variants = {
  initial: { opacity: 0, y: 20 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 24 },
  },
  exit: { opacity: 0, y: 20 },
};

export const listItemScale: Variants = {
  initial: { opacity: 0, scale: 0.8 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { type: 'spring', stiffness: 300, damping: 24 },
  },
  exit: { opacity: 0, scale: 0.8 },
};

// ============================================
// Modal/Overlay Variants
// ============================================

export const modalOverlay: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

export const modalContent: Variants = {
  initial: { opacity: 0, scale: 0.95, y: 10 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 30 },
  },
  exit: { opacity: 0, scale: 0.95, y: 10 },
};

export const drawerLeft: Variants = {
  initial: { x: '-100%' },
  animate: { x: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } },
  exit: { x: '-100%' },
};

export const drawerRight: Variants = {
  initial: { x: '100%' },
  animate: { x: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } },
  exit: { x: '100%' },
};

// ============================================
// Button/Interactive Variants
// ============================================

export const buttonTap: Variants = {
  initial: { scale: 1 },
  tap: { scale: 0.95 },
  hover: { scale: 1.02 },
};

export const buttonPulse: Variants = {
  initial: { scale: 1 },
  animate: {
    scale: [1, 1.05, 1],
    transition: { repeat: Infinity, duration: 2 },
  },
};

// ============================================
// Utility: Create Custom Variants
// ============================================

interface VariantConfig {
  duration?: number;
  delay?: number;
  ease?: Easing;
}

export function createFadeVariant(config: VariantConfig = {}): Variants {
  const { duration = 0.3, delay = 0, ease = 'easeOut' } = config;
  return {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration, delay, ease } },
    exit: { opacity: 0, transition: { duration, ease } },
  };
}

export function createSlideVariant(
  direction: 'up' | 'down' | 'left' | 'right',
  distance = 20,
  config: VariantConfig = {},
): Variants {
  const { duration = 0.3, delay = 0, ease = 'easeOut' } = config;

  const isVertical = direction === 'up' || direction === 'down';
  const initialValue = direction === 'down' || direction === 'right' ? -distance : distance;

  if (isVertical) {
    return {
      initial: { opacity: 0, y: initialValue },
      animate: {
        opacity: 1,
        y: 0,
        transition: { duration, delay, ease },
      },
      exit: {
        opacity: 0,
        y: initialValue,
        transition: { duration, ease },
      },
    };
  }

  return {
    initial: { opacity: 0, x: initialValue },
    animate: {
      opacity: 1,
      x: 0,
      transition: { duration, delay, ease },
    },
    exit: {
      opacity: 0,
      x: initialValue,
      transition: { duration, ease },
    },
  };
}
