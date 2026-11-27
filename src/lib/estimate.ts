// Fills gaps in an imported recipe without AI: a total time worked out from the
// times in its steps, and labels guessed from its title and ingredients.

import type { RecipeDraft } from '../types'
import { findDurations } from './durations'

// Fridge, freezer and soaking time isn't counted, matching how recipe times are usually given.
const NOT_COOKING = /chill|refrigerat|fridge|freez|frozen|defrost|overnight|marinate|soak|keep(?:s)? for|up to \d/i
// Done alongside an earlier step, so it doesn't add to the total.
const ALONGSIDE = /^\s*(?:meanwhile|while|in the meantime)\b/i

export function estimateMinutes(ingredients: string[], steps: string[]): number | null {
  if (!steps.length) return null
  let cooking = 0
  for (const step of steps) {
    for (const sentence of step.match(/[^.!?]+[.!?]*/g) ?? [step]) {
      if (NOT_COOKING.test(sentence) || ALONGSIDE.test(sentence)) continue
      // The middle of "15–20 mins": adding up every top end overshoots.
      for (const d of findDurations(sentence)) cooking += (d.min + d.max) / 120
    }
  }
  // Chopping and weighing: about a minute per ingredient.
  const prep = Math.min(15, Math.max(5, ingredients.length))
  return Math.round((cooking + prep) / 5) * 5
}

const DESSERT = /\b(?:cake|posset|pudding|brownies?|cookies?|tart|crumble|ice cream|mousse|cheesecake|trifle|sorbet|pavlova|meringue|fool|panna cotta|tiramisu)\b/i
const BREAKFAST = /\b(?:porridge|oats?|oatmeal|granola|pancakes?|crumpets?|on toast|breakfast|omelette|muffins?|smoothie|shakshuka|flapjacks?|french toast|eggs? benedict|bircher)\b/i
const LIGHT = /\b(?:salad|sandwich|wrap|soup|toastie|bagel)\b/i

// Only suggests labels the household has, spelt the way it spells them.
export function suggestLabels(recipe: Pick<RecipeDraft, 'title'>, labels: string[]): string[] {
  const has = (name: string) => labels.find(l => l.toLowerCase() === name)
  const title = recipe.title
  const guesses = DESSERT.test(title) ? ['dessert'] : BREAKFAST.test(title) ? ['breakfast'] : LIGHT.test(title) ? ['lunch', 'dinner'] : ['dinner']
  return guesses.map(has).filter((l): l is string => !!l)
}

// Labels are left alone when the person was already looking at one, and on a blank recipe.
export function fillGaps(draft: RecipeDraft, labels: string[]): RecipeDraft {
  const blank = !draft.title.trim() && !draft.ingredients.length
  return {
    ...draft,
    totalTime: draft.totalTime || estimateMinutes(draft.ingredients, draft.steps),
    labels: draft.labels.length || blank ? draft.labels : suggestLabels(draft, labels),
  }
}
