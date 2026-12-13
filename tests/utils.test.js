import { describe, expect, test } from 'vitest'
import {
  clamp01,
  compareEvents,
  formatDate,
  getTimestampInYear,
  inverseLerp,
  lerp,
  smootherstep
} from '@/utils'

describe('formatDate', () => {
  test('joins the known date components with dots', () => {
    expect(formatDate([1173, 7, 9, 3])).toBe('1173.7.9.3')
    expect(formatDate([1167, 10])).toBe('1167.10')
    expect(formatDate([-20000])).toBe('-20000')
  })

  test('leaves out unknown components', () => {
    expect(formatDate([1174, Number.NaN, Number.NaN])).toBe('1174')
  })
})

describe('getTimestampInYear', () => {
  // A Rosharan year has 10 months of 10 weeks, each week has 5 days
  test('counts days from the start of the year', () => {
    expect(getTimestampInYear([0, 0, 0])).toBe(0)
    expect(getTimestampInYear([0, 0, 4])).toBe(4)
    expect(getTimestampInYear([0, 1, 0])).toBe(5)
    expect(getTimestampInYear([1, 0, 0])).toBe(50)
    expect(getTimestampInYear([9, 9, 4])).toBe(499)
  })
})

describe('interpolation', () => {
  test('lerp moves from a to b', () => {
    expect(lerp(10, 20, 0)).toBe(10)
    expect(lerp(10, 20, 0.25)).toBe(12.5)
    expect(lerp(10, 20, 1)).toBe(20)
  })

  test('inverseLerp undoes lerp and stays between 0 and 1', () => {
    for (const t of [0, 0.1, 0.5, 0.9, 1]) {
      expect(inverseLerp(1120, 1130, lerp(1120, 1130, t))).toBeCloseTo(t)
    }
    expect(inverseLerp(1120, 1130, 1100)).toBe(0)
    expect(inverseLerp(1120, 1130, 1150)).toBe(1)
  })

  test('clamp01 keeps values between 0 and 1', () => {
    expect(clamp01(-2)).toBe(0)
    expect(clamp01(0.3)).toBe(0.3)
    expect(clamp01(7)).toBe(1)
  })

  test('smootherstep eases from 0 to 1', () => {
    expect(smootherstep(-1)).toBe(0)
    expect(smootherstep(0)).toBe(0)
    expect(smootherstep(0.5)).toBe(0.5)
    expect(smootherstep(1)).toBe(1)
    expect(smootherstep(2)).toBe(1)
    expect(smootherstep(0.25) + smootherstep(0.75)).toBeCloseTo(1)

    let previous = 0
    for (let t = 0.05; t <= 1; t += 0.05) {
      expect(smootherstep(t)).toBeGreaterThan(previous)
      previous = smootherstep(t)
    }
  })
})

describe('compareEvents', () => {
  const ids = events => events.map(event => event.id)

  test('sorts events by year, then month, week and day', () => {
    const events = [
      { id: 'later-day', date: [1173, 3, 4, 3] },
      { id: 'next-year', date: [1174, 1, 1, 1] },
      { id: 'earlier-month', date: [1173, 2, 9, 5] },
      { id: 'earlier-day', date: [1173, 3, 4, 1] },
      { id: 'far-past', date: [-20000] },
      { id: 'earlier-week', date: [1173, 3, 2, 5] }
    ]

    expect(ids(events.sort(compareEvents))).toEqual([
      'far-past',
      'earlier-month',
      'earlier-week',
      'earlier-day',
      'later-day',
      'next-year'
    ])
  })

  test('orders events of the same date by tie breaker', () => {
    const events = [
      { id: 'third', date: [1173, 3, 4, 3], tieBreaker: 3 },
      { id: 'first', date: [1173, 3, 4, 3], tieBreaker: 1 },
      { id: 'second', date: [1173, 3, 4, 3], tieBreaker: 2 }
    ]

    expect(ids(events.sort(compareEvents))).toEqual(['first', 'second', 'third'])
  })

  test('puts an event without tie breaker before one with a tie breaker on the same date', () => {
    const plain = { id: 'plain', date: [1173, 3, 4, 3] }
    const ordered = { id: 'ordered', date: [1173, 3, 4, 3], tieBreaker: 1 }

    expect(compareEvents(plain, ordered)).toBeLessThan(0)
    expect(compareEvents(ordered, plain)).toBeGreaterThan(0)
  })

  test('puts a less precise date before the dates it contains', () => {
    expect(compareEvents({ date: [1173] }, { date: [1173, 3, 4, 3] })).toBeLessThan(0)
    expect(compareEvents({ date: [1173, 3] }, { date: [1173, 3, 4] })).toBeLessThan(0)
  })
})
