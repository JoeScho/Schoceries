// How well a recipe fits eating linked with less rheumatoid arthritis (RA) pain: Mediterranean-style,
// plenty of veg, oily fish, olive oil, pulses, whole grains and nuts, and little processed or red meat,
// sugar or fried food. Keyword rules over the ingredient lines, like the sustainability score, so it's
// a rough guide and not medical advice. Nightshades (tomato, potato, peppers) aren't counted: the
// evidence against them is weak. See docs/superpowers/specs/2026-12-02-ra-score-design.md.

import { categorise } from './categories'
import { parseIngredient } from './ingredients'

interface Factor {
  id: string
  label: string
  weight: number
  match: RegExp
  // Phrases taken out of the line before matching, e.g. "peanut butter" so it isn't read as butter.
  except?: RegExp[]
}

const w = (...words: string[]) => new RegExp(`\\b(?:${words.join('|')})\\b`)

const NOT_MEAT = /\b(?:veggie|vegetarian|vegan|plant[- ]based|quorn|soya|soy|tofu|bean|lentil|mushroom|turkey|chicken)\s+[a-z]+/g

export const FACTORS: Factor[] = [
  // Helps
  { id: 'oily-fish', label: 'oily fish', weight: 3,
    match: w('salmon', 'mackerel', 'sardines?', 'trout', 'herrings?', 'anchov(?:y|ies)', 'kippers?', 'pilchards?', 'sprats?', 'fresh tuna', 'tuna steaks?') },
  { id: 'olive-oil', label: 'olive oil', weight: 1, match: w('olive oil') },
  { id: 'pulses', label: 'beans and lentils', weight: 1,
    match: w('lentils?', 'chickpeas?', 'dal', 'dhal', 'hummus', 'houmous', 'edamame',
      '(?:kidney|black|cannellini|butter|borlotti|haricot|pinto|flageolet|aduki|mung|black-eyed) beans?', 'beans'),
    except: [/\b(?:green|french|runner|fine|string|coffee|cocoa|vanilla|jelly|baked)\s+beans?\b/g] },
  { id: 'whole-grains', label: 'whole grains', weight: 1,
    match: w('oats', 'oat', 'porridge', 'brown rice', 'wild rice', 'wholemeal', 'wholewheat', 'whole wheat', 'wholegrain', 'quinoa',
      'pearl barley', 'barley', 'bulgur', 'bulghur', 'buckwheat', 'spelt', 'freekeh', 'rye') },
  { id: 'nuts-seeds', label: 'nuts and seeds', weight: 1,
    match: w('walnuts?', 'almonds?', 'pecans?', 'hazelnuts?', 'pistachios?', 'cashews?', 'brazil nuts?', 'pine nuts', 'flaxseeds?',
      'linseeds?', 'chia', 'pumpkin seeds', 'sunflower seeds', 'sesame seeds', 'hemp seeds', 'mixed seeds', 'tahini') },
  { id: 'greens', label: 'leafy greens', weight: 0.5,
    match: w('spinach', 'kale', 'chard', 'cavolo nero', 'rocket', 'watercress', 'spring greens', 'pak choi', 'bok choy', 'broccoli', 'tenderstem') },
  { id: 'berries', label: 'berries', weight: 0.5, match: w('blueberr(?:y|ies)', 'raspberr(?:y|ies)', 'strawberr(?:y|ies)', 'blackberr(?:y|ies)', 'cherr(?:y|ies)', 'berries'),
    except: [/\bcherry tomato(?:es)?\b/g] },
  { id: 'spices', label: 'turmeric or ginger', weight: 0.5, match: w('turmeric', 'ginger'), except: [/\bginger (?:ale|beer|biscuits?|nuts?)\b/g] },

  // Counts against
  { id: 'processed-meat', label: 'processed meat', weight: -2.5,
    match: w('bacon', 'sausages?', 'ham', 'salami', 'chorizo', 'pepperoni', 'prosciutto', 'pancetta', 'lardons?', 'hot dogs?',
      'frankfurters?', 'corned beef', 'black pudding', 'nduja', "n'duja", 'spam', 'parma ham', 'serrano'),
    except: [NOT_MEAT] },
  { id: 'red-meat', label: 'red meat', weight: -2,
    match: w('beef', 'steak', 'lamb', 'pork', 'mince', 'veal', 'venison', 'goat', 'brisket', 'oxtail', 'mutton'),
    except: [NOT_MEAT, /\bbeef (?:stock|tomato(?:es)?)\b/g, /\bpork (?:scratchings)\b/g] },
  { id: 'fried', label: 'deep frying', weight: -1.5, match: /\bdeep[- ]?fr(?:y|ied|ying)\b|\bfor frying\b|\boil for (?:deep )?frying\b/ },
  { id: 'sugar', label: 'sugar', weight: -1,
    match: w('sugar', 'caster sugar', 'icing sugar', 'golden syrup', 'maple syrup', 'honey', 'agave', 'condensed milk', 'milk chocolate',
      'white chocolate', 'chocolate', 'sweets', 'marshmallows?', 'caramel', 'toffee', 'treacle', 'jam'),
    except: [/\bsugar snap(?: peas?)?\b/g, /\bdark chocolate\b/g, /\bno added sugar\b/g, /\bsugar[- ]free\b/g] },
  { id: 'refined-flour', label: 'white flour or pastry', weight: -0.5,
    match: w('plain flour', 'self[- ]raising flour', 'white flour', 'strong white', 'white bread', 'puff pastry', 'shortcrust', 'filo', 'pastry') },
  { id: 'saturated-fat', label: 'butter or cream', weight: -0.5,
    match: w('butter', 'double cream', 'single cream', 'whipping cream', 'clotted cream', 'cream', 'lard', 'ghee', 'suet'),
    except: [/\b(?:peanut|nut|almond|cashew|cocoa|shea|apple)\s+butter\b/g, /\bbutter\s?(?:beans?|nut|nut squash|lettuce)\b/g, /\bbutternut\b/g,
      /\b(?:coconut|soured|sour) cream\b/g, /\bcream of tartar\b/g, /\bcream cheese\b/g, /\bice cream\b/g] },
]

const BY_ID = new Map(FACTORS.map(f => [f.id, f]))

// Produce that counts as a vegetable or fruit for the variety bonus. Herbs, citrus garnishes and potatoes
// don't, and ginger is already counted as a spice.
// Checked against the last word, so "handful parsley" and "new potato" are caught too.
const NOT_VEG = new Set(['potato', 'lemon', 'lime', 'ginger', 'coriander', 'parsley', 'basil', 'mint', 'dill', 'chive', 'lemongrass',
  'thyme', 'rosemary', 'sage', 'oregano', 'tarragon', 'leaf', 'herb', 'zest', 'juice'])
const countsAsVeg = (name: string) =>
  categorise(name) === 'produce' && (name === 'sweet potato' || !NOT_VEG.has(name.split(' ').pop()!))
const VEG_EACH = 0.5
const VEG_MAX = 2.5

export interface RaScore {
  score: number // 0–10
  scored: boolean // false when nothing in the recipe was recognised either way
  helps: string[]
  hurts: string[]
  veg: number // distinct vegetables and fruit counted
}

function clean(line: string): string {
  return ` ${line.toLowerCase().replace(/[’']/g, "'").replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ')} `
}

export function matchFactors(line: string): string[] {
  const text = clean(line)
  return FACTORS.filter(f => {
    let s = text
    for (const e of f.except ?? []) s = s.replace(e, ' ')
    return f.match.test(s)
  }).map(f => f.id)
}

// Each factor counts once per recipe, whatever the quantity: ingredient lines are free text.
export function raScore(ingredients: string[]): RaScore {
  const found = new Set<string>()
  const veg = new Set<string>()
  for (const line of ingredients) {
    for (const id of matchFactors(line)) found.add(id)
    const name = parseIngredient(line).name
    if (countsAsVeg(name)) veg.add(name)
  }
  const factors = [...found].map(id => BY_ID.get(id)!)
  const vegBonus = Math.min(VEG_MAX, veg.size * VEG_EACH)
  const total = 5 + factors.reduce((a, f) => a + f.weight, 0) + vegBonus
  return {
    score: Math.max(0, Math.min(10, total)),
    scored: factors.length > 0 || veg.size > 0,
    helps: [...factors.filter(f => f.weight > 0).sort((a, b) => b.weight - a.weight).map(f => f.label),
      ...(veg.size ? [`${veg.size} veg or fruit`] : [])],
    hurts: factors.filter(f => f.weight < 0).sort((a, b) => a.weight - b.weight).map(f => f.label),
    veg: veg.size,
  }
}

export function raBand(s: RaScore): string {
  if (!s.scored) return 'Not enough to judge'
  if (s.score >= 8) return 'Very RA-friendly'
  if (s.score >= 6) return 'RA-friendly'
  if (s.score >= 4) return 'Mixed'
  return 'Less RA-friendly'
}

export function raLabel(s: RaScore): string {
  return s.scored ? `${Math.round(s.score)}/10 · ${raBand(s)}` : 'RA-friendly: not enough to judge'
}
