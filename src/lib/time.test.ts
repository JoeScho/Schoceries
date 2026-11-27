import { describe, expect, it } from 'vitest'
import { formatMinutes } from './time'

describe('formatMinutes', () => {
  it('shows minutes, hours, or both', () => {
    expect(formatMinutes(1)).toBe('1 min')
    expect(formatMinutes(45)).toBe('45 mins')
    expect(formatMinutes(60)).toBe('1 hr')
    expect(formatMinutes(90)).toBe('1 hr 30 mins')
    expect(formatMinutes(125)).toBe('2 hrs 5 mins')
  })
})
