/**
 * React Native Mock for Jest
 */

export const Dimensions = {
  get: jest.fn(() => ({
    width: 375,
    height: 812,
  })),
};

export const Platform = {
  OS: 'ios',
  select: jest.fn((obj) => obj.ios || obj.default),
};

export const PixelRatio = {
  roundToNearestPixel: (value: number) => Math.round(value),
  get: () => 2,
};

export const StyleSheet = {
  create: jest.fn((styles) => styles),
  flatten: jest.fn((style) => style),
};

export const Animated = {
  View: 'Animated.View',
  Text: 'Animated.Text',
  Value: jest.fn(() => ({
    setValue: jest.fn(),
    interpolate: jest.fn(),
  })),
  timing: jest.fn(() => ({
    start: jest.fn(),
  })),
  spring: jest.fn(() => ({
    start: jest.fn(),
  })),
};

export default {
  Dimensions,
  Platform,
  PixelRatio,
  StyleSheet,
  Animated,
};
