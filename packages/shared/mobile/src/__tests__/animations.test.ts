/**
 * Animation Presets Unit Tests
 */

import {
  enteringPresets,
  exitingPresets,
  animationCombinations,
  springConfigs,
  timingConfigs,
  staggerDelay,
  createSpring,
  createTiming,
} from '../animations/presets';

describe('enteringPresets', () => {
  it('should have fade animations', () => {
    expect(enteringPresets.fadeIn).toBeDefined();
    expect(enteringPresets.fadeInUp).toBeDefined();
    expect(enteringPresets.fadeInDown).toBeDefined();
    expect(enteringPresets.fadeInLeft).toBeDefined();
    expect(enteringPresets.fadeInRight).toBeDefined();
  });

  it('should have slide animations', () => {
    expect(enteringPresets.slideInUp).toBeDefined();
    expect(enteringPresets.slideInDown).toBeDefined();
    expect(enteringPresets.slideInLeft).toBeDefined();
    expect(enteringPresets.slideInRight).toBeDefined();
  });

  it('should have spring animations', () => {
    expect(enteringPresets.springFadeIn).toBeDefined();
    expect(enteringPresets.springSlideUp).toBeDefined();
    expect(enteringPresets.springSlideDown).toBeDefined();
  });

  it('should have zoom and bounce animations', () => {
    expect(enteringPresets.zoomIn).toBeDefined();
    expect(enteringPresets.bounceIn).toBeDefined();
  });

  it('should have flip animations', () => {
    expect(enteringPresets.flipInX).toBeDefined();
    expect(enteringPresets.flipInY).toBeDefined();
  });
});

describe('exitingPresets', () => {
  it('should have fade animations', () => {
    expect(exitingPresets.fadeOut).toBeDefined();
    expect(exitingPresets.fadeOutUp).toBeDefined();
    expect(exitingPresets.fadeOutDown).toBeDefined();
    expect(exitingPresets.fadeOutLeft).toBeDefined();
    expect(exitingPresets.fadeOutRight).toBeDefined();
  });

  it('should have slide animations', () => {
    expect(exitingPresets.slideOutUp).toBeDefined();
    expect(exitingPresets.slideOutDown).toBeDefined();
    expect(exitingPresets.slideOutLeft).toBeDefined();
    expect(exitingPresets.slideOutRight).toBeDefined();
  });

  it('should have spring animations', () => {
    expect(exitingPresets.springFadeOut).toBeDefined();
    expect(exitingPresets.springSlideOutUp).toBeDefined();
    expect(exitingPresets.springSlideOutDown).toBeDefined();
  });

  it('should have zoom and bounce animations', () => {
    expect(exitingPresets.zoomOut).toBeDefined();
    expect(exitingPresets.bounceOut).toBeDefined();
  });

  it('should have flip animations', () => {
    expect(exitingPresets.flipOutX).toBeDefined();
    expect(exitingPresets.flipOutY).toBeDefined();
  });
});

describe('animationCombinations', () => {
  it('should have fadeUp combination', () => {
    expect(animationCombinations.fadeUp.entering).toBeDefined();
    expect(animationCombinations.fadeUp.exiting).toBeDefined();
  });

  it('should have fadeDown combination', () => {
    expect(animationCombinations.fadeDown.entering).toBeDefined();
    expect(animationCombinations.fadeDown.exiting).toBeDefined();
  });

  it('should have slide combinations', () => {
    expect(animationCombinations.slideUp).toBeDefined();
    expect(animationCombinations.slideDown).toBeDefined();
    expect(animationCombinations.slideLeft).toBeDefined();
    expect(animationCombinations.slideRight).toBeDefined();
  });

  it('should have zoom and bounce combinations', () => {
    expect(animationCombinations.zoom.entering).toBeDefined();
    expect(animationCombinations.zoom.exiting).toBeDefined();
    expect(animationCombinations.bounce.entering).toBeDefined();
    expect(animationCombinations.bounce.exiting).toBeDefined();
  });
});

describe('springConfigs', () => {
  it('should have gentle config', () => {
    expect(springConfigs.gentle).toEqual({ damping: 20, stiffness: 100 });
  });

  it('should have bouncy config', () => {
    expect(springConfigs.bouncy).toEqual({ damping: 10, stiffness: 200 });
  });

  it('should have stiff config', () => {
    expect(springConfigs.stiff).toEqual({ damping: 30, stiffness: 300 });
  });

  it('should have slow config', () => {
    expect(springConfigs.slow).toEqual({ damping: 20, stiffness: 50 });
  });

  it('should have fast config', () => {
    expect(springConfigs.fast).toEqual({ damping: 15, stiffness: 400 });
  });
});

describe('timingConfigs', () => {
  it('should have fast config with duration 150', () => {
    expect(timingConfigs.fast.duration).toBe(150);
  });

  it('should have normal config with duration 300', () => {
    expect(timingConfigs.normal.duration).toBe(300);
  });

  it('should have slow config with duration 500', () => {
    expect(timingConfigs.slow.duration).toBe(500);
  });

  it('should have easing functions', () => {
    expect(timingConfigs.linear.easing).toBeDefined();
    expect(timingConfigs.easeIn.easing).toBeDefined();
    expect(timingConfigs.easeOut.easing).toBeDefined();
    expect(timingConfigs.easeInOut.easing).toBeDefined();
  });
});

describe('staggerDelay', () => {
  it('should calculate delay for index 0', () => {
    expect(staggerDelay(0)).toBe(0);
  });

  it('should calculate delay with default 50ms', () => {
    expect(staggerDelay(1)).toBe(50);
    expect(staggerDelay(2)).toBe(100);
    expect(staggerDelay(5)).toBe(250);
  });

  it('should calculate delay with custom delay', () => {
    expect(staggerDelay(1, 100)).toBe(100);
    expect(staggerDelay(3, 100)).toBe(300);
  });
});

describe('createSpring', () => {
  it('should create spring animation with default gentle preset', () => {
    // Just verify the function can be called without error
    expect(() => createSpring(100)).not.toThrow();
  });

  it('should create spring animation with specified preset', () => {
    expect(() => createSpring(100, 'bouncy')).not.toThrow();
    expect(() => createSpring(50, 'stiff')).not.toThrow();
  });
});

describe('createTiming', () => {
  it('should create timing animation with default normal preset', () => {
    // Just verify the function can be called without error
    expect(() => createTiming(100)).not.toThrow();
  });

  it('should create timing animation with specified preset', () => {
    expect(() => createTiming(100, 'fast')).not.toThrow();
    expect(() => createTiming(0, 'slow')).not.toThrow();
  });
});
