import { describe, expect, it } from 'vitest'
import { delta, domain, fmtDelta, niceTicks, severity, stack, tickFormat, toneFor, wantsHorizontal, xTickIndices } from './scale'

describe('niceTicks', () => {
  it('gives clean steps from zero', () => {
    expect(niceTicks(0, 470)).toEqual([0, 100, 200, 300, 400, 500])
    expect(niceTicks(0, 9)).toEqual([0, 2, 4, 6, 8, 10])
    expect(niceTicks(0, 23000)).toEqual([0, 5000, 10000, 15000, 20000, 25000])
  })
  it('handles negatives and flat data', () => {
    expect(niceTicks(-40, 60)[0]).toBeLessThanOrEqual(-40)
    expect(niceTicks(5, 5).length).toBeGreaterThan(1)
  })
})

describe('domain', () => {
  it('anchors at zero', () => expect(domain([5, 9])).toEqual([0, 9]))
  it('can float', () => expect(domain([5, 9], { zero: false })).toEqual([5, 9]))
  it('survives empty input', () => expect(domain([])).toEqual([0, 1]))
})

describe('stack', () => {
  it('stacks positives up and negatives down', () => {
    expect(stack([[1, 2], [3, -1]])).toEqual([[[0, 1], [0, 2]], [[1, 4], [0, -1]]])
  })
})

describe('delta and tone', () => {
  it('computes percent change', () => expect(delta(120, 100)).toEqual({ abs: 20, pct: 0.2, dir: 'up' }))
  it('has no percent from zero', () => expect(delta(5, 0)?.pct).toBeNull())
  it('returns null without a previous value', () => expect(delta(5, null)).toBeNull())
  it('colors by whether up is good', () => {
    expect(toneFor('up', 'up')).toBe('positive')
    expect(toneFor('up', 'down')).toBe('negative')
    expect(toneFor('down', 'down')).toBe('positive')
    expect(toneFor('flat', 'up')).toBe('neutral')
  })
  it('formats signed deltas', () => {
    expect(fmtDelta({ abs: 20, pct: 0.2, dir: 'up' })).toBe('+20%')
    expect(fmtDelta({ abs: -3, pct: null, dir: 'down' })).toBe('−3')
  })
})

describe('severity', () => {
  it('spend style: high is bad', () => {
    expect(severity(50, 100)).toBe('positive')
    expect(severity(80, 100)).toBe('warning')
    expect(severity(95, 100)).toBe('negative')
  })
  it('attainment style: low is bad', () => {
    expect(severity(95, 100, { goodWhen: 'up' })).toBe('positive')
    expect(severity(5, 100, { goodWhen: 'up' })).toBe('negative')
  })
})

describe('layout rules', () => {
  it('turns bars horizontal past 8 characters', () => {
    expect(wantsHorizontal(['Oct', 'Nov'])).toBe(false)
    expect(wantsHorizontal(['Groceries and household'])).toBe(true)
  })
  it('picks first, last and spaced x ticks', () => {
    expect(xTickIndices(3)).toEqual([0, 1, 2])
    expect(xTickIndices(30, 4)).toEqual([0, 10, 19, 29])
  })
  it('compacts big axes only', () => {
    expect(tickFormat([0, 500, 1000])(1000)).toBe('1,000')
    expect(tickFormat([0, 10000, 20000])(20000)).toBe('20K')
  })
})
