// The ways the Recipes screen can be ordered, and the choice remembered on this device.

import type { PlanEntry, Recipe } from '../types'
import { raScore, type RaScore } from './raScore'
import type { Scale } from './scales'
import { scoreRecipe, type RecipeScore } from './seasons'

export type RecipeOrder = 'alphabetical' | 'most-used' | 'sustainability' | 'ra-friendly' | 'recent' | 'quickest'

export const RECIPE_ORDERS: { value: RecipeOrder; label: string }[] = [
  { value: 'alphabetical', label: 'Alphabetical' },
  { value: 'most-used', label: 'Most used' },
  { value: 'sustainability', label: 'Sustainability' },
  { value: 'ra-friendly', label: 'RA-friendly' },
  { value: 'recent', label: 'Recently added' },
  { value: 'quickest', label: 'Quickest first' },
]

// The orders on offer: a scale switched off in Settings takes its order with it.
export function availableOrders(shown: Scale[]): { value: RecipeOrder; label: string }[] {
  return RECIPE_ORDERS.filter(o => (o.value !== 'sustainability' && o.value !== 'ra-friendly') || shown.includes(o.value))
}

// A saved order whose scale has since been hidden falls back to alphabetical (and comes back if it's shown again).
export function effectiveOrder(order: RecipeOrder, shown: Scale[]): RecipeOrder {
  return availableOrders(shown).some(o => o.value === order) ? order : 'alphabetical'
}

const byTitle = (a: Recipe, b: Recipe) => a.title.localeCompare(b.title, 'en-GB', { sensitivity: 'base', numeric: true })

// Highest rank first, falling back to the title so equal recipes keep a steady order.
function byRank(recipes: Recipe[], rank: (r: Recipe) => number): Recipe[] {
  const ranks = new Map(recipes.map(r => [r.id, rank(r)]))
  return [...recipes].sort((a, b) => ranks.get(b.id)! - ranks.get(a.id)! || byTitle(a, b))
}

// `scores` lets a caller that has already scored the recipes avoid doing it twice.
export function orderRecipes(
  recipes: Recipe[],
  order: RecipeOrder,
  ctx: { plan: PlanEntry[]; month: number; scores?: Map<string, Pick<RecipeScore, 'score' | 'scored'>>; raScores?: Map<string, RaScore> },
): Recipe[] {
  switch (order) {
    case 'most-used': {
      const cooked = new Map<string, number>()
      for (const meal of ctx.plan) if (meal.cooked) cooked.set(meal.recipeId, (cooked.get(meal.recipeId) ?? 0) + 1)
      return byRank(recipes, r => cooked.get(r.id) ?? 0)
    }
    case 'sustainability':
      return byRank(recipes, r => (ctx.scores?.get(r.id) ?? scoreRecipe(r.ingredients, ctx.month)).score)
    case 'ra-friendly':
      // Recipes with nothing to judge sit in the middle, at 5.
      return byRank(recipes, r => (ctx.raScores?.get(r.id) ?? raScore(r.ingredients)).score)
    case 'recent':
      // A recipe saved moments ago has no server timestamp yet. It is the newest, so it goes first.
      return byRank(recipes, r => r.createdAt?.toMillis() ?? Infinity)
    case 'quickest':
      // Shortest first; recipes without a time go to the end.
      return byRank(recipes, r => (r.totalTime ? -r.totalTime : -Infinity))
    default:
      return [...recipes].sort(byTitle)
  }
}

const KEY = 'schoceries.recipeOrder'

// Storage can be missing or blocked (private browsing); the order then just isn't remembered.
export function loadRecipeOrder(): RecipeOrder {
  try {
    const saved = localStorage.getItem(KEY)
    return RECIPE_ORDERS.find(o => o.value === saved)?.value ?? 'alphabetical'
  } catch {
    return 'alphabetical'
  }
}

export function saveRecipeOrder(order: RecipeOrder): void {
  try {
    localStorage.setItem(KEY, order)
  } catch {
    // Not remembered; nothing else to do.
  }
}
