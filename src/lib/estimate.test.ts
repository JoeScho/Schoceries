import { describe, expect, it } from 'vitest'
import type { RecipeDraft } from '../types'
import { estimateMinutes, fillGaps, suggestLabels } from './estimate'

const LABELS = ['Breakfast', 'Lunch', 'Dinner', 'Dessert']
const draft = (extra: Partial<RecipeDraft>): RecipeDraft => ({
  title: 'Soup', image: null, sourceUrl: null, servings: 4, ingredients: ['1 onion'], steps: ['Simmer for 20 mins.'], labels: [], ...extra,
})

describe('estimateMinutes', () => {
  it('adds the middle of each time in the steps to a minute of prep per ingredient', () => {
    // 7.5 + 20 + 5 prep (the minimum) = 32.5, which rounds to 35.
    expect(estimateMinutes(['a', 'b'], ['Fry for 5–10 mins.', 'Simmer for 20 minutes.'])).toBe(35)
  })

  it('caps prep at 15 minutes', () => {
    expect(estimateMinutes(Array(30).fill('x'), ['Bake for 30 mins.'])).toBe(45)
  })

  it('leaves out chilling, freezing and steps done alongside another', () => {
    expect(estimateMinutes(['a'], [
      'Simmer for 20 mins.',
      'Meanwhile, boil the pasta for 10 mins.',
      'Chill for 3 hours.',
      'Will keep frozen for up to three months. Defrost in the fridge overnight, then warm for 30 mins.',
    ])).toBe(25)
  })

  it('has nothing to go on without steps', () => {
    expect(estimateMinutes(['a'], [])).toBeNull()
  })
})

describe('suggestLabels', () => {
  it.each([
    ['Peaches and Cream Posset', ['Dessert']],
    ['Caramelised Apple Oatmeal', ['Breakfast']],
    ['Peas on Toast', ['Breakfast']],
    ['Cucumber Edamame Salad', ['Lunch', 'Dinner']],
    ['Lentil Soup', ['Lunch', 'Dinner']],
    ['Fish Pie', ['Dinner']],
  ])('%s', (title, labels) => {
    expect(suggestLabels({ title }, LABELS)).toEqual(labels)
  })

  it('only suggests labels the household has, in its spelling', () => {
    expect(suggestLabels({ title: 'Lentil Soup' }, ['dinner', 'Weekend'])).toEqual(['dinner'])
    expect(suggestLabels({ title: 'Fish Pie' }, ['Weekend'])).toEqual([])
  })
})

describe('fillGaps', () => {
  it('fills in a missing time and labels', () => {
    expect(fillGaps(draft({}), LABELS)).toMatchObject({ totalTime: 25, labels: ['Lunch', 'Dinner'] })
  })

  it('keeps a time and labels the recipe already has', () => {
    expect(fillGaps(draft({ totalTime: 90, labels: ['Dessert'] }), LABELS)).toMatchObject({ totalTime: 90, labels: ['Dessert'] })
  })

  it('leaves a blank recipe alone', () => {
    expect(fillGaps(draft({ title: '', ingredients: [], steps: [] }), LABELS)).toMatchObject({ totalTime: null, labels: [] })
  })
})
