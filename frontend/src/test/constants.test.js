import { describe, it, expect } from 'vitest'
import { startOfDay, endOfDay, formatDateRangeLabel, QUICK_COMPARE_OPTIONS } from '../components/compare/constants.js'

describe('startOfDay', () => {
  it('sets time to 00:00:00.000', () => {
    const d = new Date(2025, 5, 15, 14, 30, 45)
    const result = startOfDay(d)
    expect(result.getHours()).toBe(0)
    expect(result.getMinutes()).toBe(0)
    expect(result.getSeconds()).toBe(0)
    expect(result.getMilliseconds()).toBe(0)
  })

  it('preserves the date', () => {
    const d = new Date(2025, 5, 15, 23, 59, 59)
    const result = startOfDay(d)
    expect(result.getFullYear()).toBe(2025)
    expect(result.getMonth()).toBe(5)
    expect(result.getDate()).toBe(15)
  })
})

describe('endOfDay', () => {
  it('sets time to 23:59:59.999', () => {
    const d = new Date(2025, 5, 15, 8, 0, 0)
    const result = endOfDay(d)
    expect(result.getHours()).toBe(23)
    expect(result.getMinutes()).toBe(59)
    expect(result.getSeconds()).toBe(59)
    expect(result.getMilliseconds()).toBe(999)
  })
})

describe('formatDateRangeLabel', () => {
  it('returns single date when from and to are same day', () => {
    const from = new Date(2025, 5, 15, 0, 0, 0).toISOString()
    const to = new Date(2025, 5, 15, 23, 59, 59).toISOString()
    const result = formatDateRangeLabel(from, to)
    expect(result).not.toContain('~')
  })

  it('returns range with tilde when from and to are different days', () => {
    const from = new Date(2025, 5, 14, 0, 0, 0).toISOString()
    const to = new Date(2025, 5, 15, 23, 59, 59).toISOString()
    const result = formatDateRangeLabel(from, to)
    expect(result).toContain('~')
  })
})

describe('QUICK_COMPARE_OPTIONS', () => {
  it('has 4 options', () => {
    expect(QUICK_COMPARE_OPTIONS).toHaveLength(4)
  })

  it('each option has key, label, and getRange', () => {
    for (const opt of QUICK_COMPARE_OPTIONS) {
      expect(opt.key).toBeTruthy()
      expect(opt.label).toBeTruthy()
      expect(typeof opt.getRange).toBe('function')
    }
  })

  it('getRange returns valid ISO date strings for all options', () => {
    for (const opt of QUICK_COMPARE_OPTIONS) {
      const range = opt.getRange()
      expect(range.fromA).toBeTruthy()
      expect(range.toA).toBeTruthy()
      expect(range.fromB).toBeTruthy()
      expect(range.toB).toBeTruthy()
      expect(new Date(range.fromA).toISOString()).toBeTruthy()
      expect(new Date(range.toA).toISOString()).toBeTruthy()
      expect(new Date(range.fromB).toISOString()).toBeTruthy()
      expect(new Date(range.toB).toISOString()).toBeTruthy()
    }
  })

  it('period A is always before period B', () => {
    for (const opt of QUICK_COMPARE_OPTIONS) {
      const range = opt.getRange()
      expect(new Date(range.fromA).getTime()).toBeLessThan(new Date(range.fromB).getTime())
    }
  })

  it('fromA < toA and fromB < toB', () => {
    for (const opt of QUICK_COMPARE_OPTIONS) {
      const range = opt.getRange()
      expect(new Date(range.fromA).getTime()).toBeLessThan(new Date(range.toA).getTime())
      expect(new Date(range.fromB).getTime()).toBeLessThan(new Date(range.toB).getTime())
    }
  })

  it('has unique keys', () => {
    const keys = QUICK_COMPARE_OPTIONS.map(o => o.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})
