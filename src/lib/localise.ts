// Makes an imported recipe read like a British one: no coriander, UK names
// for American ingredients and kit, and metric amounts. Spoons are left alone.
// Also capitalises the title and the start of each ingredient and step.

import type { RecipeDraft } from '../types'
import { parseIngredient } from './ingredients'

// --- Coriander ---------------------------------------------------------------

const MOD = String.raw`(?:(?:a|some|the|few|little|handful|of|small|large|bunch|fresh|freshly|roughly|finely|chopped|ground|torn|picked|extra)\s+)*`
const HERB = String.raw`(?:coriander|cilantro)(?:\s+(?:leaves|leaf|stalks?|stems?|sprigs?|seeds?|powder))?`
const MENTION = /\b(coriander|cilantro)\b/i
const ONLY_HERB = new RegExp(String.raw`^${MOD}${HERB}$`, 'i')
// Stops "coriander and serve" losing the verb along with the herb.
const NOT_A_CLAUSE = String.raw`(?!\s*(?:then|serve|season|stir|cook|leave|enjoy|garnish|top|transfer|remove|set|let|mix|toss|squeeze|sprinkle|scatter|spoon|pour|add|place|put|bake|fry)\b)`

// "mint and coriander", "coriander, mint", "(cilantro)" lose just the coriander part.
const ALTERNATIVES = [
  new RegExp(String.raw`\s*\(\s*(?:or\s+)?${MOD}${HERB}\s*\)`, 'gi'),
  new RegExp(String.raw`,?\s+(?:and|or|&|\/)\s+${MOD}${HERB}\b`, 'gi'),
  new RegExp(String.raw`\b${MOD}${HERB}\s*(?:,|\band\b|\bor\b|&|\/)\s*${NOT_A_CLAUSE}`, 'gi'),
  new RegExp(String.raw`,\s*${MOD}${HERB}\b`, 'gi'),
]

function dropAlternatives(text: string): string {
  return ALTERNATIVES.reduce((s, re) => s.replace(re, ''), text).replace(/\s{2,}/g, ' ').trim()
}

// Sentences that still mention it ("Scatter over the coriander.") are dropped.
function dropSentences(text: string): string {
  const cleaned = dropAlternatives(text)
  if (!MENTION.test(cleaned)) return cleaned
  return (cleaned.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [cleaned])
    .filter(s => !MENTION.test(s))
    .join('')
    .trim()
}

// --- Names -------------------------------------------------------------------

// American -> British. Plurals are listed where they don't just take an "s".
const NAMES: [string, string][] = [
  ['shrimp paste', 'shrimp paste'],
  ['scallions', 'spring onions'], ['scallion', 'spring onion'],
  ['green onions', 'spring onions'], ['green onion', 'spring onion'],
  ['eggplants', 'aubergines'], ['eggplant', 'aubergine'],
  ['zucchinis', 'courgettes'], ['zucchini', 'courgette'],
  ['arugula', 'rocket'],
  ['bell peppers', 'peppers'], ['bell pepper', 'pepper'], ['capsicums', 'peppers'], ['capsicum', 'pepper'],
  ['rutabagas', 'swedes'], ['rutabaga', 'swede'],
  ['beets', 'beetroot'], ['beet', 'beetroot'],
  ['snow peas', 'mangetout'], ['garbanzo beans', 'chickpeas'], ['garbanzos', 'chickpeas'],
  ['fava beans', 'broad beans'], ['lima beans', 'butter beans'], ['navy beans', 'haricot beans'],
  ['romaine lettuce', 'cos lettuce'], ['romaine', 'cos lettuce'],
  ['shrimps', 'prawns'], ['shrimp', 'prawns'],
  ['ground beef', 'beef mince'], ['ground pork', 'pork mince'], ['ground lamb', 'lamb mince'],
  ['ground turkey', 'turkey mince'], ['ground chicken', 'chicken mince'], ['ground meat', 'mince'],
  ['canadian bacon', 'back bacon'],
  ['heavy whipping cream', 'double cream'], ['heavy cream', 'double cream'], ['whipping cream', 'double cream'],
  ['light cream', 'single cream'], ['half-and-half', 'single cream'],
  ['all-purpose flour', 'plain flour'], ['all purpose flour', 'plain flour'],
  ['self-rising flour', 'self-raising flour'], ['self rising flour', 'self-raising flour'],
  ['cornstarch', 'cornflour'], ['corn starch', 'cornflour'],
  ["confectioners' sugar", 'icing sugar'], ['confectioners sugar', 'icing sugar'], ['powdered sugar', 'icing sugar'],
  ['superfine sugar', 'caster sugar'],
  ['baking soda', 'bicarbonate of soda'],
  ['tomato paste', 'tomato puree'],
  ['red pepper flakes', 'chilli flakes'], ['crushed red pepper', 'chilli flakes'],
  ['chilies', 'chillies'], ['chiles', 'chillies'], ['chilis', 'chillies'], ['chili', 'chilli'], ['chile', 'chilli'],
  ['canola oil', 'rapeseed oil'],
  ['molasses', 'black treacle'],
  ['graham crackers', 'digestive biscuits'], ['graham cracker', 'digestive biscuit'],
  ['bouillon cubes', 'stock cubes'], ['bouillon cube', 'stock cube'], ['broth', 'stock'],
  ['skillet', 'frying pan'], ['stovetop', 'hob'], ['stove top', 'hob'],
  ['broiler', 'grill'], ['broiled', 'grilled'], ['broiling', 'grilling'], ['broil', 'grill'],
  ['plastic wrap', 'cling film'], ['parchment paper', 'baking paper'], ['aluminum foil', 'foil'],
  ['cookie sheet', 'baking tray'], ['baking sheet', 'baking tray'], ['sheet pan', 'baking tray'],
  ['cheesecloth', 'muslin'],
  ['flavors', 'flavours'], ['flavor', 'flavour'], ['colors', 'colours'], ['color', 'colour'],
]

const NAME_LOOKUP = new Map(NAMES.map(([us, uk]) => [us.toLowerCase(), uk]))
const NAME_RE = new RegExp(
  String.raw`\b(${[...NAMES].sort((a, b) => b[0].length - a[0].length).map(([us]) => us).join('|')})\b`,
  'gi',
)

function britishNames(text: string): string {
  return text.replace(NAME_RE, match => {
    const uk = NAME_LOOKUP.get(match.toLowerCase()) ?? match
    return /^[A-Z]/.test(match) ? uk[0].toUpperCase() + uk.slice(1) : uk
  })
}

// --- Units -------------------------------------------------------------------

const FRACTIONS: Record<string, number> = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 }
const NUM = String.raw`(?:\d+\s+[½⅓⅔¼¾⅛⅜⅝⅞]|\d+\s+\d+\/\d+|\d+\/\d+|\d*[½⅓⅔¼¾⅛⅜⅝⅞]|\d+(?:\.\d+)?)`
const AMOUNT = String.raw`${NUM}(?:\s*(?:-|–|to)\s*${NUM})?`
// \b doesn't work before "½", so an amount just mustn't follow a digit, letter or slash.
const LEAD = String.raw`(?<![\w.\/])`

function readNum(s: string): number {
  const t = s.trim()
  const mixed = t.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
  const spaced = t.match(/^(\d+)\s+([½⅓⅔¼¾⅛⅜⅝⅞])$/)
  if (spaced) return Number(spaced[1]) + FRACTIONS[spaced[2]]
  const frac = t.match(/^(\d+)\/(\d+)$/)
  if (frac) return Number(frac[1]) / Number(frac[2])
  const uni = t.match(/^(\d*)([½⅓⅔¼¾⅛⅜⅝⅞])$/)
  if (uni) return Number(uni[1] || 0) + FRACTIONS[uni[2]]
  return Number(t)
}

function readAmount(s: string): number[] {
  return s.split(/\s*(?:-|–|\bto\b)\s*/).filter(Boolean).map(readNum)
}

// Grams in one US cup, for things a UK cook would weigh. Liquids and anything else go to ml.
const LIQUID = /water|milk|stock|cream|oil|juice|wine|vinegar|sauce|yoghurt|yogurt|syrup|honey/i
const CUP_GRAMS: [RegExp, number][] = [
  [/spring onions?/i, 100],
  [/\bpeas\b|sweetcorn|\bcorn\b/i, 140],
  [/berries/i, 150],
  [/orzo|couscous/i, 180],
  [/edamame/i, 150],
  [/feta/i, 150],
  [/cottage cheese|ricotta/i, 225],
  [/broccoli|cauliflower/i, 90],
  [/kale/i, 65],
  [/spinach|rocket|watercress|lettuce/i, 30],
  [/parsley|basil|mint|dill|herbs/i, 30],
  [/onions?|shallots?/i, 160],
  [/icing sugar|powdered sugar/i, 120],
  [/brown sugar/i, 220],
  [/sugar/i, 200],
  [/flour|cocoa/i, 125],
  [/butter(?!milk)/i, 225],
  [/oats/i, 90],
  [/rice|quinoa|lentils/i, 190],
  [/breadcrumbs|panko/i, 60],
  [/grated|shredded|parmesan|cheddar|mozzarella/i, 100],
  [/almonds|walnuts|pecans|cashews|peanuts|nuts/i, 130],
  [/chocolate chips/i, 170],
  [/raisins|sultanas/i, 150],
]

const CUP_ML = 240

// Rounds to what a recipe would say: 5s and 10s, then kg/l past a thousand.
function metric(value: number, unit: 'g' | 'ml'): string {
  if (value >= 1000) return `${Math.round(value / 100) / 10}${unit === 'g' ? 'kg' : 'l'}`
  if (value < 10) return `${Math.max(1, Math.round(value))}${unit}`
  return `${Math.round(value / (value < 250 ? 5 : 10)) * (value < 250 ? 5 : 10)}${unit}`
}

const celsius = (f: string) => `${Math.round(((Number(f) - 32) * 5) / 9 / 10) * 10}°C`

function cm(inches: number): string {
  const v = inches * 2.54
  return `${v < 10 ? Math.round(v * 2) / 2 : Math.round(v)}cm`
}

function amounts(raw: string, one: (n: number) => string): string {
  const parts = readAmount(raw).map(one)
  if (parts.length === 1) return parts[0]
  // "240–480ml" rather than "240ml–480ml".
  const unit = parts[1].replace(/^[\d.]+/, '')
  return parts[0].endsWith(unit) ? `${parts[0].slice(0, -unit.length)}–${parts[1]}` : parts.join('–')
}

const IMPERIAL = String.raw`(?:cups?|fl\.?\s*oz\.?|fluid\s+ounces?|oz\.?|ounces?|lbs?\.?|pounds?|pints?|quarts?|qts?\.?|gallons?|inch(?:es)?|in\.)`
const METRIC = String.raw`(?:g|grams?|kg|kgs|ml|l|litres?|liters?|cm|mm)\b`
const DEGREES_F = String.raw`(\d{3})\s*(?:°\s*F|º\s*F|degrees?\s*F(?:ahrenheit)?|F\b)`
const DEGREES_C = String.raw`\d{2,3}\s*(?:°\s*C|º\s*C|degrees?\s*C(?:elsius)?|C\b)(?:\s*\(?\s*(?:fan|gas)[^)]*\)?)?`

// "1 cup (120g)", "120g (1 cup)", "350°F / 180°C": keep the metric half the author gave.
const DUAL = [
  new RegExp(String.raw`${LEAD}${AMOUNT}\s*-?\s*${IMPERIAL}(?![a-z])\s*(?:\(\s*|\/\s*)(${AMOUNT}\s*${METRIC})(?:\s*\))?`, 'gi'),
  new RegExp(String.raw`${LEAD}(${AMOUNT}\s*${METRIC})\s*(?:\(\s*|\/\s*)${AMOUNT}\s*-?\s*${IMPERIAL}(?![a-z])(?:\s*\))?`, 'gi'),
  new RegExp(String.raw`\b${DEGREES_F}\s*(?:\(\s*|\/\s*|or\s+)(${DEGREES_C})(?:\s*\))?`, 'gi'),
  new RegExp(String.raw`\b(${DEGREES_C})\s*(?:\(\s*|\/\s*|or\s+)${DEGREES_F}(?:\s*\))?`, 'gi'),
]

function metricUnits(text: string): string {
  let s = text
  s = s.replace(DUAL[0], '$1').replace(DUAL[1], '$1')
  s = s.replace(DUAL[2], '$2').replace(DUAL[3], '$1')

  s = s.replace(new RegExp(String.raw`\b${DEGREES_F}`, 'gi'), (_, f) => celsius(f))
  // "350 degrees" or "400°" with no letter is Fahrenheit when it's too hot to be Celsius.
  s = s.replace(/\b(\d{3})\s*(?:°|º|degrees?\b)(?!\s*[CF]\b)/gi, (match, f) => (Number(f) >= 275 ? celsius(f) : match))

  // "9x13-inch pan"
  s = s.replace(/\b(\d+)\s*[x×]\s*(\d+)\s*-?\s*inch(?:es)?\b/gi, (_, a, b) => `${cm(Number(a)).replace('cm', '')} x ${cm(Number(b))}`)

  // Sticks of butter are 113g each.
  s = s.replace(new RegExp(String.raw`${LEAD}(${AMOUNT})\s+sticks?\s+(?=(?:of\s+)?(?:\w+\s+)?butter)`, 'gi'), (_, a) => `${amounts(a, n => metric(n * 113, 'g'))} `)

  return s.replace(new RegExp(String.raw`${LEAD}(${AMOUNT})\s*-?\s*(${IMPERIAL})(?![a-z])`, 'gi'), (match, a: string, u: string, offset: number, whole: string) => {
    const unit = u.toLowerCase().replace(/\.$/, '')
    if (/^fl|^fluid/.test(unit)) return amounts(a, n => metric(n * 29.57, 'ml'))
    if (/^oz|^ounce/.test(unit)) return amounts(a, n => metric(n * 28.35, 'g'))
    if (/^lb|^pound/.test(unit)) return amounts(a, n => metric(n * 453.6, 'g'))
    if (/^pint/.test(unit)) return amounts(a, n => metric(n * 473, 'ml'))
    if (/^q/.test(unit)) return amounts(a, n => metric(n * 946, 'ml'))
    if (/^gallon/.test(unit)) return amounts(a, n => metric(n * 3785, 'ml'))
    if (/^in/.test(unit)) return amounts(a, cm)
    if (/^cup/.test(unit)) {
      // Weigh it if the rest of the line is something a UK recipe would weigh.
      const what = whole.slice(offset + match.length).split(/[,(]/)[0].slice(0, 40)
      const grams = LIQUID.test(what) ? undefined : CUP_GRAMS.find(([re]) => re.test(what))?.[1]
      return amounts(a, n => (grams ? metric(n * grams, 'g') : metric(n * CUP_ML, 'ml')))
    }
    return match
  })
}

// A cup of something you'd weigh, already converted to millilitres, becomes grams.
const ML_LINE = new RegExp(String.raw`^(${AMOUNT})\s*(ml|l)\s+(.+)$`, 'i')

function weighSolids(line: string): string {
  const m = line.match(ML_LINE)
  if (!m) return line
  const [, a, unit, rest] = m
  const what = rest.split(/[,(]/)[0].slice(0, 40)
  const grams = LIQUID.test(what) ? undefined : CUP_GRAMS.find(([re]) => re.test(what))?.[1]
  if (!grams) return line
  const ml = unit.toLowerCase() === 'l' ? 1000 : 1
  return `${amounts(a, n => metric((n * ml * grams) / CUP_ML, 'g'))} ${rest}`
}

// --- Tidying -----------------------------------------------------------------

const FRACTION_CHARS: Record<string, string> = {
  '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞',
}
const DECIMAL_CHARS: Record<string, string> = { '5': '½', '25': '¼', '75': '¾' }
const AFTER_NUMBER = String.raw`(?<=[\d½⅓⅔¼¾⅛⅜⅝⅞]\s?)`
// A trailing full stop is kept when it ends a sentence.
const UNIT_DOT = String.raw`(?:\.(?=\s+\p{L}))?`
const METRIC_WORDS: [RegExp, string][] = [
  [/^(?:grams?|g)$/i, 'g'], [/^(?:kilograms?|kg)$/i, 'kg'], [/^(?:millilit(?:re|er)s?|ml)$/i, 'ml'], [/^(?:lit(?:re|er)s?|l)$/i, 'l'],
]
const COUNT_UNITS = 'clove|sprig|tin|can|pack|packet|slice|handful|bunch|jar|block|stick'
// Words that legitimately repeat.
const DOUBLED_OK = new Set(['piri', 'peri', 'mahi', 'cous', 'bang'])
const PROPER: [RegExp, string][] = [
  ['jersey royals?', 'Jersey Royal'], ['maris piper', 'Maris Piper'], ['scotch bonnet', 'Scotch bonnet'],
  ['italian', 'Italian'], ['parmesan', 'Parmesan'], ['dijon', 'Dijon'], ['worcestershire', 'Worcestershire'],
  ['persian', 'Persian'], ['english', 'English'], ['chinese', 'Chinese'], ['savoy', 'Savoy'], ['aleppo', 'Aleppo'],
  ['greek', 'Greek'], ['thai', 'Thai'], ['mexican', 'Mexican'], ['spanish', 'Spanish'], ['french', 'French'],
  ['japanese', 'Japanese'], ['korean', 'Korean'], ['indian', 'Indian'], ['kalamata', 'Kalamata'], ['tenderstem', 'Tenderstem'],
].map(([word, proper]) => [new RegExp(String.raw`\b${word}\b`, 'gi'), proper] as [RegExp, string])

// Spoons, metric units and repeated words, for ingredients and steps alike.
function tidyText(text: string): string {
  return text
    .replace(new RegExp(String.raw`${AFTER_NUMBER}\b(?:tablespoons?|tbsps?|tbs)\b${UNIT_DOT}`, 'giu'), 'tbsp')
    .replace(new RegExp(String.raw`${AFTER_NUMBER}\b(?:teaspoons?|tsps?)\b${UNIT_DOT}`, 'giu'), 'tsp')
    .replace(/(\d)\s*(grams?|kilograms?|millilit(?:re|er)s?|lit(?:re|er)s?|g|kg|ml|l)\b/gi, (match, n, u) => {
      const unit = METRIC_WORDS.find(([re]) => re.test(u))?.[1]
      return unit ? `${n}${unit}` : match
    })
    .replace(/\b(\p{L}+)(?:\s+\1\b)+/giu, (match, word: string) => (DOUBLED_OK.has(word.toLowerCase()) ? match : word))
}

// Lines Written Like A Title go to sentence case, keeping proper nouns and acronyms.
function sentenceCase(line: string): string {
  // Notes in brackets are usually lower case already, so they don't count.
  const words = line.replace(/\([^)]*\)/g, ' ').match(/\p{L}[\p{L}'’-]*/gu) ?? []
  const isProper = (w: string) => PROPER.some(([re]) => { re.lastIndex = 0; return re.test(w) })
  const isUnit = (w: string) => new RegExp(String.raw`^(?:tsp|tbsp|(?:${COUNT_UNITS})s?)$`).test(w)
  const counted = (/^\p{L}/u.test(line) ? words.slice(1) : words).filter(w => !isProper(w) && !isUnit(w))
  const capitalised = counted.filter(w => /^\p{Lu}\p{Ll}/u.test(w))
  if (!capitalised.length || capitalised.length * 2 < counted.length) return line
  let first = /^\p{L}/u.test(line)
  return line.replace(/\p{L}[\p{L}'’-]*/gu, w => {
    if (first) { first = false; return w }
    // A lone "I" stays a capital.
    return /^\p{Lu}\p{Ll}+(?:['’-]\p{L}+)*$/u.test(w) && !isProper(w) ? w.toLowerCase() : w
  })
}

function tidyIngredient(line: string): string {
  let s = tidyText(line)
    .replace(/(\d)(?!(?:g|kg|ml|l|cm|mm|x|[CF])\b)(?=[A-Za-z])/g, '$1 ')
    // "Half a lemon"
    .replace(/^half\s+an?\s+/i, '½ ')
    // "1 1/2", "1/2", "1 ½", "0.5", "1.5"
    .replace(/(\d+)\s+(\d\/\d)\b/g, (match, whole, f) => (FRACTION_CHARS[f] ? whole + FRACTION_CHARS[f] : match))
    .replace(/(?<![\d\/])(\d\/\d)(?![\d\/])/g, f => FRACTION_CHARS[f] ?? f)
    .replace(/(\d+)\s+([½⅓⅔¼¾⅛⅜⅝⅞])/g, '$1$2')
    .replace(/(?<![\d.])(\d+)\.(5|25|75)(?!\d)(?!\s*(?:g|kg|ml|l|cm|mm)\b)/g, (_, whole, d) => (whole === '0' ? '' : whole) + DECIMAL_CHARS[d])
    // "90g of oats", "1 tsp of butter"
    .replace(/(\d(?:g|kg|ml|l)|\b(?:tsp|tbsp))\s+of\s+/gi, '$1 ')
    // "4 Clove" -> "4 cloves"
    .replace(new RegExp(String.raw`^(\d+)\s+(${COUNT_UNITS})\b`, 'i'), (_, n, u) => `${n} ${u.toLowerCase()}${Number(n) > 1 ? 's' : ''}`)
    // "((~2 tsp))", "lemon, (~2 tsp)", "onion, (diced)"
    .replace(/\(\(([^()]*)\)\)/g, '($1)')
    .replace(/,\s*\((?=[~\d½⅓⅔¼¾⅛⅜⅝⅞])/g, ' (')
    .replace(/,\s*\(([^()]*)\)/g, ', $1')
    .replace(/[\s.,*]+$/, '')
  // "oyster mushrooms 100g"
  s = s.replace(new RegExp(String.raw`^(\D+?)\s+(${AMOUNT}\s*(?:g|kg|ml|l))$`, 'i'), '$2 $1')
  s = sentenceCase(s)
  for (const [re, proper] of PROPER) s = s.replace(re, proper)
  return weighSolids(s)
}

// --- Capitals ----------------------------------------------------------------

const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'n', 'of', 'on', 'or', 'the', 'to', 'with'])

// Only ever raises a letter, so "BBQ" and "McDonald's" survive.
const capitalise = (s: string) => s.replace(/^([^\p{L}\p{N}]*)(\p{Ll})/u, (_, lead, c) => lead + c.toUpperCase())

export function titleCase(title: string): string {
  return title
    .split(/(\s+)/)
    .map((word, i) => {
      if (i === 0) return capitalise(word)
      const bare = word.replace(/[^\p{L}]/gu, '').toLowerCase()
      return SMALL_WORDS.has(bare) ? word.toLowerCase() : capitalise(word)
    })
    .join('')
}

// --- Recipe ------------------------------------------------------------------

const localiseIngredient = (line: string) => capitalise(tidyIngredient(metricUnits(britishNames(line))))
const localiseStep = (line: string) => capitalise(tidyText(metricUnits(britishNames(line))))

export function localiseRecipe<T extends Pick<RecipeDraft, 'title' | 'ingredients' | 'steps'>>(recipe: T): T {
  const title = dropAlternatives(recipe.title).replace(/\b(?:coriander|cilantro)\b\s*/gi, '').replace(/\s{2,}/g, ' ').trim()
  return {
    ...recipe,
    title: titleCase(britishNames(title || recipe.title)),
    ingredients: recipe.ingredients
      .filter(line => !ONLY_HERB.test(parseIngredient(line).name))
      .map(dropAlternatives)
      .filter(line => line && !MENTION.test(line))
      .map(localiseIngredient),
    steps: recipe.steps.map(dropSentences).filter(Boolean).map(localiseStep),
  }
}
