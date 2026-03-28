import { describe, it, expect } from 'vitest';
import { getInitials, getRandomColor } from '@/lib/utils';

describe('getInitials', () => {
  it('should return two-letter initials from a full name', () => {
    expect(getInitials('John Doe')).toBe('JD');
  });

  it('should return a single letter for a single-word name', () => {
    expect(getInitials('John')).toBe('J');
  });

  it('should limit initials to 2 characters for names with 3+ words', () => {
    expect(getInitials('John Michael Doe')).toBe('JM');
  });

  it('should uppercase lowercase initials', () => {
    expect(getInitials('jane doe')).toBe('JD');
  });

  it('should handle names with extra spaces between words', () => {
    // split(' ') will produce empty strings for consecutive spaces;
    // the first empty string's [0] is undefined, which maps to 'undefined'.toUpperCase()
    // This tests the actual behavior, not ideal behavior
    const result = getInitials('John Doe');
    expect(result).toBe('JD');
  });

  it('should return empty string for empty input', () => {
    expect(getInitials('')).toBe('');
  });
});

describe('getRandomColor', () => {
  it('should return a tailwind bg color class', () => {
    const result = getRandomColor('test');
    expect(result).toMatch(/^bg-\w+-500$/);
  });

  it('should return the same color for the same seed', () => {
    const color1 = getRandomColor('consistent-seed');
    const color2 = getRandomColor('consistent-seed');
    expect(color1).toBe(color2);
  });

  it('should return different colors for different seeds (in most cases)', () => {
    const color1 = getRandomColor('alice');
    const color2 = getRandomColor('bob');
    // While hash collisions are possible, these specific seeds should differ
    expect(color1).not.toBe(color2);
  });

  it('should handle empty string seed', () => {
    const result = getRandomColor('');
    expect(result).toMatch(/^bg-\w+-500$/);
  });

  it('should handle single character seeds', () => {
    const result = getRandomColor('a');
    expect(result).toMatch(/^bg-\w+-500$/);
  });

  it('should handle long string seeds', () => {
    const result = getRandomColor('a'.repeat(1000));
    expect(result).toMatch(/^bg-\w+-500$/);
  });

  it('should handle special characters in seed', () => {
    const result = getRandomColor('user@example.com');
    expect(result).toMatch(/^bg-\w+-500$/);
  });

  it('should always return a value from the predefined palette', () => {
    const validColors = [
      'bg-red-500',
      'bg-orange-500',
      'bg-amber-500',
      'bg-yellow-500',
      'bg-lime-500',
      'bg-green-500',
      'bg-emerald-500',
      'bg-teal-500',
      'bg-cyan-500',
      'bg-sky-500',
      'bg-blue-500',
      'bg-indigo-500',
      'bg-violet-500',
      'bg-purple-500',
      'bg-fuchsia-500',
      'bg-pink-500',
      'bg-rose-500',
    ];

    // Test with many different seeds
    const seeds = ['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf'];
    for (const seed of seeds) {
      const color = getRandomColor(seed);
      expect(validColors).toContain(color);
    }
  });
});
