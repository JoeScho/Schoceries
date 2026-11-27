import { describe, expect, it } from 'vitest'
import { findDurations } from './durations'

const read = (text: string) => findDurations(text).map(d => [text.slice(d.start, d.end), d.min, d.max])

describe('findDurations', () => {
  it.each([
    ['Cook for 6 minutes.', [['6 minutes', 360, 360]]],
    ['Simmer for 15–20 mins until thick.', [['15–20 mins', 900, 1200]]],
    ['Bake for 30-40 minutes, tossing halfway.', [['30-40 minutes', 1800, 2400]]],
    ['Fry for 1 to 2 minutes.', [['1 to 2 minutes', 60, 120]]],
    ['Roast for 1 hr 30 mins.', [['1 hr 30 mins', 5400, 5400]]],
    ['Simmer for 45 mins-1 hr until broken down.', [['45 mins-1 hr', 2700, 3600]]],
    ['Chill for at least 3 hours.', [['3 hours', 10800, 10800]]],
    ['Cook for about 30 seconds until fragrant.', [['30 seconds', 30, 30]]],
    ['Stir for a minute.', [['a minute', 60, 60]]],
    ['Bake for 1½ hours.', [['1½ hours', 5400, 5400]]],
    ['Sear 1-2 mins per side, then rest 5 mins.', [['1-2 mins', 60, 120], ['5 mins', 300, 300]]],
  ])('%s', (text, expected) => {
    expect(read(text)).toEqual(expected)
  })

  it.each([
    'Heat the oven to 200°C.',
    'Cut into 2cm pieces.',
    'Serves 4.',
    'Keep for up to 3 days in the fridge.',
  ])('finds nothing in "%s"', text => {
    expect(read(text)).toEqual([])
  })
})
