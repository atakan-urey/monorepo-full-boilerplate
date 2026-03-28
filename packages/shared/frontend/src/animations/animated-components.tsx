'use client';

import * as React from 'react';
import { motion, MotionProps, AnimatePresence } from 'framer-motion';
import {
  fadeIn,
  fadeInUp,
  fadeInDown,
  fadeInLeft,
  fadeInRight,
  scaleIn,
  slideUp,
  slideDown,
  slideLeft,
  slideRight,
  staggerContainer,
  listItem,
} from './variants';

// ============================================
// Base Animated Component Props
// ============================================

interface AnimatedProps extends MotionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  as?: keyof React.JSX.IntrinsicElements;
}

// ============================================
// Fade Components
// ============================================

export function FadeIn({
  children,
  className,
  delay = 0,
  duration = 0.3,
  ...props
}: AnimatedProps) {
  return (
    <motion.div
      className={className}
      variants={fadeIn}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function FadeInUp({
  children,
  className,
  delay = 0,
  duration = 0.3,
  ...props
}: AnimatedProps) {
  return (
    <motion.div
      className={className}
      variants={fadeInUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function FadeInDown({
  children,
  className,
  delay = 0,
  duration = 0.3,
  ...props
}: AnimatedProps) {
  return (
    <motion.div
      className={className}
      variants={fadeInDown}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function FadeInLeft({
  children,
  className,
  delay = 0,
  duration = 0.3,
  ...props
}: AnimatedProps) {
  return (
    <motion.div
      className={className}
      variants={fadeInLeft}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function FadeInRight({
  children,
  className,
  delay = 0,
  duration = 0.3,
  ...props
}: AnimatedProps) {
  return (
    <motion.div
      className={className}
      variants={fadeInRight}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

// ============================================
// Scale Components
// ============================================

export function ScaleIn({
  children,
  className,
  delay = 0,
  duration = 0.3,
  ...props
}: AnimatedProps) {
  return (
    <motion.div
      className={className}
      variants={scaleIn}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

// ============================================
// Slide Components
// ============================================

export function SlideUp({
  children,
  className,
  delay = 0,
  duration = 0.3,
  ...props
}: AnimatedProps) {
  return (
    <motion.div
      className={className}
      variants={slideUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration, delay, type: 'spring', stiffness: 300, damping: 30 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function SlideDown({
  children,
  className,
  delay = 0,
  duration = 0.3,
  ...props
}: AnimatedProps) {
  return (
    <motion.div
      className={className}
      variants={slideDown}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration, delay, type: 'spring', stiffness: 300, damping: 30 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function SlideLeft({
  children,
  className,
  delay = 0,
  duration = 0.3,
  ...props
}: AnimatedProps) {
  return (
    <motion.div
      className={className}
      variants={slideLeft}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration, delay, type: 'spring', stiffness: 300, damping: 30 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function SlideRight({
  children,
  className,
  delay = 0,
  duration = 0.3,
  ...props
}: AnimatedProps) {
  return (
    <motion.div
      className={className}
      variants={slideRight}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration, delay, type: 'spring', stiffness: 300, damping: 30 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

// ============================================
// List Animation Components
// ============================================

interface StaggeredListProps extends Omit<AnimatedProps, 'children'> {
  children: React.ReactNode[];
}

export function StaggeredList({ children, className, ...props }: StaggeredListProps) {
  return (
    <motion.div
      className={className}
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      exit="exit"
      {...props}
    >
      {React.Children.map(children, (child) => (
        <motion.div variants={listItem}>{child}</motion.div>
      ))}
    </motion.div>
  );
}

interface AnimatedListProps {
  children: React.ReactNode[];
  className?: string;
}

export function AnimatedList({ children, className }: AnimatedListProps) {
  return (
    <div className={className}>
      <AnimatePresence mode="popLayout">
        {React.Children.map(children, (child, index) => (
          <motion.div
            key={index}
            variants={listItem}
            initial="initial"
            animate="animate"
            exit="exit"
            layout
          >
            {child}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ============================================
// Presence Wrapper
// ============================================

interface AnimatedPresenceProps {
  children: React.ReactNode;
  show: boolean;
  mode?: 'sync' | 'wait' | 'popLayout';
}

export function AnimatedPresenceWrapper({ children, show, mode = 'wait' }: AnimatedPresenceProps) {
  return <AnimatePresence mode={mode}>{show && children}</AnimatePresence>;
}

// ============================================
// Page Transition Component
// ============================================

interface PageTransitionProps extends AnimatedProps {
  key?: string | number;
}

export function PageTransition({ children, className, key, ...props }: PageTransitionProps) {
  return (
    <motion.div
      key={key}
      className={className}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
