// Works out which ingredients each step uses, and splits the step text so its
// cooking times can start a timer. Steps like "mix all the remaining
// ingredients together" get the ingredients they mean.

import { findDurations } from './durations'
import { parseIngredient } from './ingredients'

export type StepPart = { kind: 'text'; text: string } | { kind: 'timer'; text: string; seconds: number }

export interface AnnotatedStep {
  parts: StepPart[]
  ingredients: string[] // lines from the ingredient list, in list order
}

// "2 red peppers, deseeded and chopped" -> "2 red peppers"
export const shortIngredient = (line: string) => line.split(/\s*[,(]/)[0].trim()

// Last words too generic to stand for an ingredient on their own ("pepper" could be black or red).
const GENERIC = new Set(['pepper', 'powder', 'flake', 'seed', 'juice', 'zest', 'paste', 'sauce', 'leaf', 'leaves', 'cheese', 'sugar', 'milk', 'choice', 'taste', 'or', 'and'])
// "peanut butter" isn't peanuts and "garlic powder" isn't garlic. "Lime juice" and "miso paste" are still the lime and the miso.
const FOLLOWED_BY_TYPE = /^\s+(?:powder|oil|sauce|vinegar|flakes?|seeds?|salt|pur[ée]e|stock|milk|butter|cream|granules)\b/i
// "lime juice": the match covers the whole phrase, so "lemon juice" the ingredient can win over "lemon".
const PART_OF = /^\s+(?:juice|zest)\b/i

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// "red lentil" -> /red lentils?/; "berry" -> /berr(?:y|ies)/
function nameRegex(name: string): RegExp {
  const words = name.split(' ').map(escape)
  const last = words.pop()!
  const plural = last.endsWith('y') ? `${last.slice(0, -1)}(?:y|ies)` : `${last}(?:s|es)?`
  return new RegExp(String.raw`\b${[...words, plural].join(String.raw`\s+`)}\b`, 'gi')
}

// Which ingredient lines each name points to: its full name, then shorter endings
// ("cracked black pepper" -> "black pepper") when only one ingredient has them.
function namePatterns(names: string[]): Map<string, number[]> {
  const exact = new Map<string, number[]>()
  names.forEach((n, i) => n && exact.set(n, [...(exact.get(n) ?? []), i]))
  const endings = new Map<string, number[]>()
  names.forEach((n, i) => {
    const words = n.split(' ')
    for (let k = 1; k < words.length; k++) {
      const ending = words.slice(k).join(' ')
      if (k === words.length - 1 && GENERIC.has(ending)) continue
      endings.set(ending, [...(endings.get(ending) ?? []), i])
    }
  })
  const out = new Map(exact)
  for (const [ending, idx] of endings) {
    if (exact.has(ending)) continue
    if (new Set(idx.map(i => names[i])).size === 1) out.set(ending, idx)
  }
  return out
}

const REMAINING = /\b(?:remaining|rest of the|other)\s+ingredients\b/i
const ALL = /\b(?:all|the)\s+(?:of\s+)?(?:the\s+)?ingredients\b|\b(?:everything|all)\s+together\b|\b(?:mix|combine|stir|toss|blend|whisk)\s+everything\b|\b(?:mix|combine|stir|toss|blend|whisk)\b[^.]*\btogether\b/i
// "Whisk all the dressing ingredients": which lines those are isn't written down, so no list.
const PART_OF_RECIPE = /\b(?:dressing|sauce|marinade|topping|glaze|pesto|chimichurri|batter|crumble|filling|drizzle)\b/i

interface Match { start: number; end: number; named: number; timer?: number; lines?: number[] }

export function annotateSteps(ingredients: string[], steps: string[]): AnnotatedStep[] {
  const names = ingredients.map(l => parseIngredient(l).name)
  const patterns = [...namePatterns(names)].map(([name, lines]) => ({ re: nameRegex(name), lines }))
  const mentioned = new Set<number>()
  let pool: number[] = [] // used since the last "together" step

  return steps.map(step => {
    const found: Match[] = findDurations(step).map(d => ({ start: d.start, end: d.end, named: 0, timer: d.min }))
    for (const { re, lines } of patterns) {
      for (const m of step.matchAll(re)) {
        let end = m.index! + m[0].length
        if (FOLLOWED_BY_TYPE.test(step.slice(end))) continue
        end += step.slice(end).match(PART_OF)?.[0].length ?? 0
        found.push({ start: m.index!, end, named: m[0].length, lines })
      }
    }
    // Earliest first, then the longest; on a tie, the name that matched more of it.
    found.sort((a, b) => a.start - b.start || b.end - a.end || b.named - a.named)

    // Ingredient names stay as plain text; only timers split the step.
    const parts: StepPart[] = []
    const here = new Set<number>()
    let at = 0 // end of the last match taken, so overlapping matches are skipped
    let written = 0 // end of the text already in parts
    for (const f of found) {
      if (f.start < at) continue
      at = f.end
      if (f.lines) {
        // Repeated lines ("½ tsp cumin" twice) are used up in order; after that, the last one again.
        const line = f.lines.find(i => !mentioned.has(i)) ?? f.lines[f.lines.length - 1]
        if (!mentioned.has(line)) pool.push(line)
        mentioned.add(line)
        here.add(line)
        continue
      }
      if (f.start > written) parts.push({ kind: 'text', text: step.slice(written, f.start) })
      parts.push({ kind: 'timer', text: step.slice(f.start, f.end), seconds: f.timer! })
      written = f.end
    }
    if (written < step.length) parts.push({ kind: 'text', text: step.slice(written) })

    if (!here.size && !PART_OF_RECIPE.test(step)) {
      let uses: number[] = []
      if (REMAINING.test(step)) uses = ingredients.map((_, i) => i).filter(i => !mentioned.has(i))
      else if (ALL.test(step)) uses = pool.length ? [...pool] : ingredients.map((_, i) => i)
      if (uses.length) {
        uses.forEach(i => { mentioned.add(i); here.add(i) })
        pool = []
      }
    }
    return { parts, ingredients: [...here].sort((a, b) => a - b).map(i => ingredients[i]) }
  })
}
