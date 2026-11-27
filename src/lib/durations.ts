// Finds cooking times in recipe text ("15–20 mins", "1 hr 30 mins", "a minute"), in seconds.

export interface Duration {
  start: number
  end: number
  min: number
  max: number
}

const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 }
const NUM = String.raw`(?:\d+(?:\.\d+)?[½¼¾⅓⅔]?|[½¼¾⅓⅔]|an?|one)`
const UNIT = String.raw`(?:hours?|hrs?|minutes?|mins?|seconds?|secs?)`
const PART = String.raw`${NUM}\s*${UNIT}(?:\s+(?:and\s+)?\d+\s*(?:minutes?|mins?))?`
// "15–20 mins", "45 mins-1 hr", "1 hr 30 mins"
const DURATION = new RegExp(
  String.raw`(?<![\w.])(?:(${NUM})\s*(?:-|–|to)\s*(?=${NUM}\s*${UNIT}))?(${PART})(?:\s*(?:-|–|to)\s*(${PART}))?(?![\w])`,
  'gi',
)

function number(s: string): number {
  const t = s.toLowerCase()
  if (t === 'a' || t === 'an' || t === 'one') return 1
  const m = t.match(/^(\d+(?:\.\d+)?)?([½¼¾⅓⅔])?$/)
  if (!m) return NaN
  return Number(m[1] ?? 0) + (m[2] ? FRACTIONS[m[2]] : 0)
}

const unitSeconds = (unit: string) => (/^h/i.test(unit) ? 3600 : /^m/i.test(unit) ? 60 : 1)

// "1 hr 30 mins" -> 5400
function seconds(part: string): number {
  const m = part.match(new RegExp(String.raw`^(${NUM})\s*(${UNIT})(?:\s+(?:and\s+)?(\d+)\s*(?:minutes?|mins?))?$`, 'i'))
  if (!m) return NaN
  return number(m[1]) * unitSeconds(m[2]) + (m[3] ? Number(m[3]) * 60 : 0)
}

export function findDurations(text: string): Duration[] {
  const out: Duration[] = []
  for (const m of text.matchAll(DURATION)) {
    const [whole, lowNum, first, upper] = m
    const firstSecs = seconds(first)
    let min = firstSecs
    let max = firstSecs
    if (lowNum) {
      // "15–20 mins": the low end borrows the unit from the high end.
      const unit = first.match(new RegExp(UNIT, 'i'))![0]
      min = number(lowNum) * unitSeconds(unit)
    }
    if (upper) max = seconds(upper)
    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= 0) continue
    out.push({ start: m.index!, end: m.index! + whole.length, min: Math.min(min, max), max: Math.max(min, max) })
  }
  return out
}
