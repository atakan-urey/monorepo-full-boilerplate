import { describe, it, expect } from 'vitest'

import { getInitials } from '../getInitials'

describe('getInitials', () => {
  it('should return initials from a full name with two words', () => {
    expect(getInitials('John Doe')).toBe('JD')
  })

  it('should return initials from a full name with three words', () => {
    expect(getInitials('John Michael Doe')).toBe('JMD')
  })

  it('should return a single initial for a single name', () => {
    expect(getInitials('John')).toBe('J')
  })

  it('should return empty string for empty input', () => {
    expect(getInitials('')).toBe('')
  })

  it('should handle names with multiple spaces between words', () => {
    const result = getInitials('John  Doe')

    expect(result).toBe('JD')
  })

  it('should handle lowercase names', () => {
    expect(getInitials('john doe')).toBe('jd')
  })

  it('should handle single character words', () => {
    expect(getInitials('A B C')).toBe('ABC')
  })

  it('should handle names with tab separator', () => {
    expect(getInitials('John\tDoe')).toBe('JD')
  })

  it('should handle unicode characters', () => {
    expect(getInitials('Atakan Turkoglu')).toBe('AT')
  })
})
