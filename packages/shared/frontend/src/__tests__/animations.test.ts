/**
 * Animation Variants Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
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
} from '../animations/variants';

describe('Fade Variants', () => {
  it('fadeIn should have correct structure', () => {
    expect(fadeIn.initial).toEqual({ opacity: 0 });
    expect(fadeIn.animate).toEqual({ opacity: 1 });
    expect(fadeIn.exit).toEqual({ opacity: 0 });
  });

  it('fadeInUp should animate opacity and y', () => {
    expect(fadeInUp.initial).toEqual({ opacity: 0, y: 20 });
    expect(fadeInUp.animate).toEqual({ opacity: 1, y: 0 });
    expect(fadeInUp.exit).toEqual({ opacity: 0, y: 20 });
  });

  it('fadeInDown should animate from negative y', () => {
    expect(fadeInDown.initial).toEqual({ opacity: 0, y: -20 });
    expect(fadeInDown.animate).toEqual({ opacity: 1, y: 0 });
  });

  it('fadeInLeft should animate from negative x', () => {
    expect(fadeInLeft.initial).toEqual({ opacity: 0, x: -20 });
    expect(fadeInLeft.animate).toEqual({ opacity: 1, x: 0 });
  });

  it('fadeInRight should animate from positive x', () => {
    expect(fadeInRight.initial).toEqual({ opacity: 0, x: 20 });
    expect(fadeInRight.animate).toEqual({ opacity: 1, x: 0 });
  });
});

describe('Scale Variants', () => {
  it('scaleIn should animate opacity and scale', () => {
    expect(scaleIn.initial).toEqual({ opacity: 0, scale: 0.9 });
    expect(scaleIn.animate).toEqual({ opacity: 1, scale: 1 });
    expect(scaleIn.exit).toEqual({ opacity: 0, scale: 0.9 });
  });

  it('scaleInCenter should start from scale 0', () => {
    expect(scaleInCenter.initial).toEqual({ opacity: 0, scale: 0 });
    expect(scaleInCenter.animate).toEqual({ opacity: 1, scale: 1 });
  });

  it('pop should use spring animation', () => {
    expect(pop.initial).toEqual({ scale: 0.8, opacity: 0 });
    expect(pop.animate).toHaveProperty('scale', 1);
    expect(pop.animate).toHaveProperty('opacity', 1);
    expect(pop.animate).toHaveProperty('transition');
  });
});

describe('Slide Variants', () => {
  it('slideUp should animate from bottom', () => {
    expect(slideUp.initial).toEqual({ y: '100%' });
    expect(slideUp.animate).toEqual({ y: 0 });
    expect(slideUp.exit).toEqual({ y: '100%' });
  });

  it('slideDown should animate from top', () => {
    expect(slideDown.initial).toEqual({ y: '-100%' });
    expect(slideDown.animate).toEqual({ y: 0 });
  });

  it('slideLeft should animate from right', () => {
    expect(slideLeft.initial).toEqual({ x: '100%' });
    expect(slideLeft.animate).toEqual({ x: 0 });
  });

  it('slideRight should animate from left', () => {
    expect(slideRight.initial).toEqual({ x: '-100%' });
    expect(slideRight.animate).toEqual({ x: 0 });
  });
});

describe('Container Variants', () => {
  it('staggerContainer should have stagger children config', () => {
    const animate = staggerContainer.animate as { transition: { staggerChildren: number } };
    expect(animate.transition.staggerChildren).toBe(0.1);
  });

  it('staggerContainerFast should have faster stagger', () => {
    const animate = staggerContainerFast.animate as { transition: { staggerChildren: number } };
    expect(animate.transition.staggerChildren).toBe(0.05);
  });
});

describe('List Item Variants', () => {
  it('listItem should animate opacity and y', () => {
    expect(listItem.initial).toEqual({ opacity: 0, y: 20 });
    expect(listItem.animate).toHaveProperty('opacity', 1);
    expect(listItem.animate).toHaveProperty('y', 0);
  });

  it('listItemScale should animate opacity and scale', () => {
    expect(listItemScale.initial).toEqual({ opacity: 0, scale: 0.8 });
    expect(listItemScale.animate).toHaveProperty('opacity', 1);
    expect(listItemScale.animate).toHaveProperty('scale', 1);
  });
});

describe('Modal/Overlay Variants', () => {
  it('modalOverlay should be simple fade', () => {
    expect(modalOverlay.initial).toEqual({ opacity: 0 });
    expect(modalOverlay.animate).toEqual({ opacity: 1 });
    expect(modalOverlay.exit).toEqual({ opacity: 0 });
  });

  it('modalContent should scale and fade with spring', () => {
    expect(modalContent.initial).toEqual({ opacity: 0, scale: 0.95, y: 10 });
    expect(modalContent.animate).toHaveProperty('opacity', 1);
    expect(modalContent.animate).toHaveProperty('scale', 1);
    expect(modalContent.animate).toHaveProperty('y', 0);
  });

  it('drawerLeft should slide from left', () => {
    expect(drawerLeft.initial).toEqual({ x: '-100%' });
    expect(drawerLeft.animate).toHaveProperty('x', 0);
  });

  it('drawerRight should slide from right', () => {
    expect(drawerRight.initial).toEqual({ x: '100%' });
    expect(drawerRight.animate).toHaveProperty('x', 0);
  });
});

describe('Button Variants', () => {
  it('buttonTap should have tap and hover states', () => {
    expect(buttonTap.initial).toEqual({ scale: 1 });
    expect(buttonTap.tap).toEqual({ scale: 0.95 });
    expect(buttonTap.hover).toEqual({ scale: 1.02 });
  });

  it('buttonPulse should have repeating animation', () => {
    const animate = buttonPulse.animate as { scale: number[]; transition: { repeat: number } };
    expect(animate.scale).toEqual([1, 1.05, 1]);
    expect(animate.transition.repeat).toBe(Infinity);
  });
});

describe('createFadeVariant', () => {
  it('should create fade variant with defaults', () => {
    const variant = createFadeVariant();
    expect(variant.initial).toEqual({ opacity: 0 });
    expect(variant.animate).toHaveProperty('opacity', 1);
    expect(variant.exit).toHaveProperty('opacity', 0);
  });

  it('should create fade variant with custom config', () => {
    const variant = createFadeVariant({ duration: 0.5, delay: 0.2 });
    const animate = variant.animate as { transition: { duration: number; delay: number } };
    expect(animate.transition.duration).toBe(0.5);
    expect(animate.transition.delay).toBe(0.2);
  });
});

describe('createSlideVariant', () => {
  it('should create up slide variant', () => {
    const variant = createSlideVariant('up');
    expect(variant.initial).toEqual({ opacity: 0, y: 20 });
    expect(variant.animate).toHaveProperty('y', 0);
  });

  it('should create down slide variant', () => {
    const variant = createSlideVariant('down');
    expect(variant.initial).toEqual({ opacity: 0, y: -20 });
  });

  it('should create left slide variant', () => {
    const variant = createSlideVariant('left');
    expect(variant.initial).toEqual({ opacity: 0, x: 20 });
    expect(variant.animate).toHaveProperty('x', 0);
  });

  it('should create right slide variant', () => {
    const variant = createSlideVariant('right');
    expect(variant.initial).toEqual({ opacity: 0, x: -20 });
  });

  it('should use custom distance', () => {
    const variant = createSlideVariant('up', 50);
    expect(variant.initial).toEqual({ opacity: 0, y: 50 });
  });

  it('should use custom config', () => {
    const variant = createSlideVariant('up', 20, { duration: 0.5, delay: 0.1 });
    const animate = variant.animate as { transition: { duration: number; delay: number } };
    expect(animate.transition.duration).toBe(0.5);
    expect(animate.transition.delay).toBe(0.1);
  });
});
