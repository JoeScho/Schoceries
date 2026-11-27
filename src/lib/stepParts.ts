// Splits each step into text, ingredient mentions (with the amount from the
// ingredient list) and cooking times that can start a timer. Steps like
// "mix all the remaining ingredients together" also get the list they mean.

import { findDurations } from './durations'
import { parseIngredient } from './ingredients'

export type StepPart =
  | { kind: 'text'; text: string }
  | { kind: 'ingredient'; text: string; amount: string | null }
  | { kind: 'timer'; text: string; seconds: number }

export interface AnnotatedStep {
  parts: StepPart[]
  uses: string[] // ingredient lines for an "all together" step
}

const FRACTION = '½⅓⅔¼¾⅛'
const QTY = String.raw`(?:\d+(?:\.\d+)?[${FRACTION}]?|[${FRACTION}])`
const UNIT = String.raw`(?:g|kg|ml|l|tsp|tbsp|cloves?|tins?|cans?|packs?|packets?|bunch(?:es)?|handfuls?|pinch(?:es)?|slices?|sprigs?|jars?|blocks?|sticks?|thumbs?|heads?)`
const AMOUNT = new RegExp(
  String.raw`^(?:\d+\s*x\s*\d+(?:g|ml)\s+${UNIT}|${QTY}(?:\s*(?:-|–|to)\s*${QTY})?(?:\s*${UNIT}(?![a-z]))?)`,
  'i',
)

// The amount at the start of an ingredient line, as written: "4-5 cloves", "100g", "2".
export function amountText(line: string): string | null {
  return line.trim().match(AMOUNT)?.[0] ?? null
}

// Last words too generic to stand for an ingredient on their own ("pepper" could be black or red).
const GENERIC = new Set(['pepper', 'powder', 'flake', 'seed', 'juice', 'zest', 'paste', 'sauce', 'leaf', 'leaves', 'cheese', 'sugar', 'milk', 'choice', 'taste', 'or', 'and'])
// "peanut butter" isn't peanuts and "garlic powder" isn't garlic. "Lime juice" and "miso paste" are still the lime and the miso.
const FOLLOWED_BY_TYPE = /^\s+(?:powder|oil|sauce|vinegar|flakes?|seeds?|salt|pur[ée]e|stock|milk|butter|cream|granules)\b/i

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

const NUMBER_BEFORE = new RegExp(String.raw`(?:[\d${FRACTION}]|\b(?:one|two|three|four|five|six|half|quarter)\b)[^\d${FRACTION}]{0,3}(?:\s*\S+){0,3}\s*$`, 'i')
// "lime juice": the amount goes after the whole phrase.
const PART_OF = /^\s+(?:juice|zest)\b/i
const REMAINING = /\b(?:remaining|rest of the|other)\s+ingredients\b/i
const ALL = /\b(?:all|the)\s+(?:of\s+)?(?:the\s+)?ingredients\b|\b(?:everything|all)\s+together\b|\b(?:mix|combine|stir|toss|blend|whisk)\s+everything\b|\b(?:mix|combine|stir|toss|blend|whisk)\b[^.]*\btogether\b/i
// "Whisk all the dressing ingredients": which lines those are isn't written down, so no list.
const PART_OF_RECIPE = /\b(?:dressing|sauce|marinade|topping|glaze|pesto|chimichurri|batter|crumble|filling|drizzle)\b/i

interface Match { start: number; end: number; named: number; part: StepPart; lines?: number[] }

export function annotateSteps(ingredients: string[], steps: string[]): AnnotatedStep[] {
  const names = ingredients.map(l => parseIngredient(l).name)
  const amounts = ingredients.map(amountText)
  const patterns = [...namePatterns(names)].map(([name, lines]) => ({ re: nameRegex(name), lines }))
  const mentioned = new Set<number>()
  let pool: number[] = [] // used since the last "together" step

  return steps.map(step => {
    const found: Match[] = []
    for (const d of findDurations(step)) {
      found.push({ start: d.start, end: d.end, named: 0, part: { kind: 'timer', text: step.slice(d.start, d.end), seconds: d.min } })
    }
    for (const { re, lines } of patterns) {
      for (const m of step.matchAll(re)) {
        let end = m.index! + m[0].length
        if (FOLLOWED_BY_TYPE.test(step.slice(end))) continue
        end += step.slice(end).match(PART_OF)?.[0].length ?? 0
        found.push({ start: m.index!, end, named: m[0].length, part: { kind: 'ingredient', text: step.slice(m.index!, end), amount: null }, lines })
      }
    }
    // Earliest first, then the longest; on a tie, the name that matched more of it ("lemon juice" over "lemon" + juice).
    found.sort((a, b) => a.start - b.start || b.end - a.end || b.named - a.named)
    const parts: StepPart[] = []
    let at = 0
    let named = 0
    for (const f of found) {
      if (f.start < at) continue
      if (f.start > at) parts.push({ kind: 'text', text: step.slice(at, f.start) })
      if (f.lines) {
        named++
        const line = f.lines.find(i => !mentioned.has(i))
        if (line !== undefined) {
          mentioned.add(line)
          pool.push(line)
          const statesAmount = NUMBER_BEFORE.test(step.slice(Math.max(0, f.start - 30), f.start))
          parts.push({ kind: 'ingredient', text: f.part.text, amount: statesAmount ? null : amounts[line] })
        } else {
          parts.push({ kind: 'ingredient', text: f.part.text, amount: null })
        }
      } else {
        parts.push(f.part)
      }
      at = f.end
    }
    if (at < step.length) parts.push({ kind: 'text', text: step.slice(at) })

    let uses: number[] = []
    if (named || PART_OF_RECIPE.test(step)) {
      // Named its own ingredients, or means part of the recipe: nothing to list.
    } else if (REMAINING.test(step)) uses = ingredients.map((_, i) => i).filter(i => !mentioned.has(i))
    else if (ALL.test(step)) uses = pool.length ? [...pool] : ingredients.map((_, i) => i)
    if (uses.length) {
      uses.forEach(i => mentioned.add(i))
      pool = []
    }
    return { parts, uses: uses.sort((a, b) => a - b).map(i => ingredients[i]) }
  })
}
