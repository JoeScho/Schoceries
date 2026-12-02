import { describe, expect, it } from 'vitest'
import { parseScales } from './scales'

describe('parseScales', () => {
  it('shows every scale until a choice is made', () => {
    expect(parseScales(null)).toEqual(['sustainability', 'ra-friendly'])
  })
  it('keeps the saved choice, in a fixed order', () => {
    expect(parseScales('["ra-friendly"]')).toEqual(['ra-friendly'])
    expect(parseScales('[]')).toEqual([])
  })
  it('ignores unknown or broken values', () => {
    expect(parseScales('["ra-friendly","calories"]')).toEqual(['ra-friendly'])
    expect(parseScales('not json')).toEqual(['sustainability', 'ra-friendly'])
  })
})
