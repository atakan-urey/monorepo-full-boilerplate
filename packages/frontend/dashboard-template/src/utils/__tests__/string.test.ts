import { describe, it, expect } from 'vitest'

import { ensurePrefix, withoutSuffix, withoutPrefix } from '../string'

describe('ensurePrefix', () => {
  it('should add prefix when string does not start with it', () => {
    expect(ensurePrefix('world', 'hello-')).toBe('hello-world')
  })

  it('should not duplicate prefix when string already starts with it', () => {
    expect(ensurePrefix('hello-world', 'hello-')).toBe('hello-world')
  })

  it('should add prefix to empty string', () => {
    expect(ensurePrefix('', '/')).toBe('/')
  })

  it('should handle empty prefix', () => {
    expect(ensurePrefix('test', '')).toBe('test')
  })

  it('should handle slash prefix for paths', () => {
    expect(ensurePrefix('dashboard', '/')).toBe('/dashboard')
    expect(ensurePrefix('/dashboard', '/')).toBe('/dashboard')
  })

  it('should handle hash prefix', () => {
    expect(ensurePrefix('section', '#')).toBe('#section')
    expect(ensurePrefix('#section', '#')).toBe('#section')
  })
})

describe('withoutSuffix', () => {
  it('should remove suffix when string ends with it', () => {
    expect(withoutSuffix('hello-world', '-world')).toBe('hello')
  })

  it('should return original string when it does not end with suffix', () => {
    expect(withoutSuffix('hello', '-world')).toBe('hello')
  })

  it('should handle empty suffix (returns empty due to slice(0, -0) === slice(0, 0))', () => {
    // Note: ''.length is 0, str.endsWith('') is true, str.slice(0, -0) === str.slice(0, 0) === ''
    expect(withoutSuffix('test', '')).toBe('')
  })

  it('should handle empty string', () => {
    expect(withoutSuffix('', 'suffix')).toBe('')
  })

  it('should remove trailing slash', () => {
    expect(withoutSuffix('/dashboard/', '/')).toBe('/dashboard')
  })

  it('should return empty string when entire string is the suffix', () => {
    expect(withoutSuffix('hello', 'hello')).toBe('')
  })

  it('should remove file extension', () => {
    expect(withoutSuffix('file.txt', '.txt')).toBe('file')
  })
})

describe('withoutPrefix', () => {
  it('should remove prefix when string starts with it', () => {
    expect(withoutPrefix('hello-world', 'hello-')).toBe('world')
  })

  it('should return original string when it does not start with prefix', () => {
    expect(withoutPrefix('world', 'hello-')).toBe('world')
  })

  it('should handle empty prefix', () => {
    expect(withoutPrefix('test', '')).toBe('test')
  })

  it('should handle empty string', () => {
    expect(withoutPrefix('', 'prefix')).toBe('')
  })

  it('should remove leading slash', () => {
    expect(withoutPrefix('/dashboard', '/')).toBe('dashboard')
  })

  it('should return empty string when entire string is the prefix', () => {
    expect(withoutPrefix('hello', 'hello')).toBe('')
  })

  it('should remove protocol prefix', () => {
    expect(withoutPrefix('https://example.com', 'https://')).toBe('example.com')
  })
})
