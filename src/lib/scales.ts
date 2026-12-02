// Which recipe scores (scales) show, remembered on this device. A hidden scale also leaves the Order by list.

import { useSyncExternalStore } from 'react'

export type Scale = 'sustainability' | 'ra-friendly'

export const SCALES: { value: Scale; label: string; blurb: string }[] = [
  { value: 'sustainability', label: 'Sustainability', blurb: 'British produce that is in season' },
  { value: 'ra-friendly', label: 'RA-friendly', blurb: 'Anti-inflammatory, Mediterranean-style eating' },
]

const KEY = 'schoceries.scales'
const ALL: Scale[] = SCALES.map(s => s.value)

// Anything unreadable, or never set, shows every scale.
export function parseScales(raw: string | null): Scale[] {
  if (raw === null) return ALL
  try {
    const list = JSON.parse(raw)
    return Array.isArray(list) ? ALL.filter(s => list.includes(s)) : ALL
  } catch {
    return ALL
  }
}

function load(): Scale[] {
  try { return parseScales(localStorage.getItem(KEY)) } catch { return ALL }
}

let current: Scale[] = typeof localStorage === 'undefined' ? ALL : load()
const listeners = new Set<() => void>()

export function setScaleShown(scale: Scale, shown: boolean): void {
  current = ALL.filter(s => (s === scale ? shown : current.includes(s)))
  try { localStorage.setItem(KEY, JSON.stringify(current)) } catch { /* not remembered */ }
  listeners.forEach(l => l())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useScales = (): Scale[] => useSyncExternalStore(subscribe, () => current)
