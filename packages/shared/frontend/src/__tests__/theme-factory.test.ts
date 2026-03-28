import { describe, it, expect } from 'vitest';
import { createAppTheme } from '../theme/createAppTheme';

describe('createAppTheme', () => {
  it('should create a theme with default options', () => {
    const theme = createAppTheme();

    expect(theme).toBeDefined();
    expect(theme.direction).toBe('ltr');
    expect(theme.components).toBeDefined();
    expect(theme.shape).toBeDefined();
    expect(theme.typography).toBeDefined();
  });

  it('should apply custom direction', () => {
    const theme = createAppTheme({ direction: 'rtl' });

    expect(theme.direction).toBe('rtl');
  });

  it('should apply custom border radius', () => {
    const theme = createAppTheme({ borderRadius: 12 });

    expect(theme.shape).toBeDefined();
    expect(theme.shape!.borderRadius).toBe(12);
  });

  it('should apply custom font family', () => {
    const theme = createAppTheme({ fontFamily: 'Inter, sans-serif' });

    expect(theme.typography).toBeDefined();
    // Typography should contain the custom font family
    const typo = theme.typography as Record<string, unknown>;
    expect(typo['fontFamily']).toBe('Inter, sans-serif');
  });

  it('should generate custom border radius variants', () => {
    const theme = createAppTheme({ borderRadius: 10 });

    const shape = theme.shape as Record<string, unknown>;
    const customBorderRadius = shape['customBorderRadius'] as Record<string, number>;

    // xs = max(2, 10-4) = 6
    expect(customBorderRadius['xs']).toBe(6);
    // sm = max(4, 10-2) = 8
    expect(customBorderRadius['sm']).toBe(8);
    // md = 10
    expect(customBorderRadius['md']).toBe(10);
    // lg = 12
    expect(customBorderRadius['lg']).toBe(12);
    // xl = 14
    expect(customBorderRadius['xl']).toBe(14);
  });

  it('should include colorSchemes', () => {
    const theme = createAppTheme();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const colorSchemes = (theme as any).colorSchemes;
    expect(colorSchemes).toBeDefined();
    expect(colorSchemes.light).toBeDefined();
    expect(colorSchemes.dark).toBeDefined();
  });

  it('should include light palette with primary color', () => {
    const theme = createAppTheme({ primaryColor: '#FF0000' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const colorSchemes = (theme as any).colorSchemes;
    expect(colorSchemes.light.palette.primary.main).toBe('#FF0000');
  });

  it('should include dark palette with primary color', () => {
    const theme = createAppTheme({ primaryColor: '#00FF00' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const colorSchemes = (theme as any).colorSchemes;
    expect(colorSchemes.dark.palette.primary.main).toBe('#00FF00');
  });

  it('should include shadows', () => {
    const theme = createAppTheme();

    expect(theme.shadows).toBeDefined();
    expect(Array.isArray(theme.shadows)).toBe(true);
    // MUI has 25 shadow levels (0-24)
    expect(theme.shadows!.length).toBe(25);
    expect(theme.shadows![0]).toBe('none');
  });

  it('should include custom shadows', () => {
    const theme = createAppTheme();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const customShadows = (theme as any).customShadows;
    expect(customShadows).toBeDefined();
    expect(customShadows.xs).toBeDefined();
    expect(customShadows.sm).toBeDefined();
    expect(customShadows.md).toBeDefined();
    expect(customShadows.lg).toBeDefined();
    expect(customShadows.xl).toBeDefined();
    expect(customShadows.primary).toBeDefined();
  });

  it('should include component overrides', () => {
    const theme = createAppTheme();

    expect(theme.components).toBeDefined();
    // Check for common MUI component overrides
    expect(theme.components!['MuiButton']).toBeDefined();
    expect(theme.components!['MuiCard']).toBeDefined();
    expect(theme.components!['MuiChip']).toBeDefined();
  });

  it('should use default font family when none specified', () => {
    const theme = createAppTheme();

    const typo = theme.typography as Record<string, unknown>;
    expect(typo['fontFamily']).toContain('Public Sans');
  });

  it('should include mainColorChannels', () => {
    const theme = createAppTheme();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const channels = (theme as any).mainColorChannels;
    expect(channels).toBeDefined();
    expect(channels.light).toBeDefined();
    expect(channels.dark).toBeDefined();
  });

  it('should produce bordered skin variants in colorSchemes', () => {
    const defaultTheme = createAppTheme({ skin: 'default' });
    const borderedTheme = createAppTheme({ skin: 'bordered' });

    // Both should have colorSchemes
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect((defaultTheme as any).colorSchemes).toBeDefined();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect((borderedTheme as any).colorSchemes).toBeDefined();
  });

  it('should handle all overrides without throwing', () => {
    // Ensure the overrides function runs without errors for both skin variants
    expect(() => createAppTheme({ skin: 'default' })).not.toThrow();
    expect(() => createAppTheme({ skin: 'bordered' })).not.toThrow();
  });
});
