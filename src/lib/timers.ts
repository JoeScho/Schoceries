// Cooking timers started from recipe steps. They live outside any screen so they
// keep running, and still go off, when you leave the recipe.

import { useSyncExternalStore } from 'react'

export interface Timer {
  id: number
  label: string
  total: number // ms
  endsAt: number | null // set while running
  left: number // ms, kept while paused
  doneAt: number | null
}

let timers: Timer[] = []
let nextId = 1
let ticker: number | undefined
let lastBeep = 0
let audio: AudioContext | undefined
const listeners = new Set<() => void>()

const RING_FOR = 60_000
const BEEP_EVERY = 4_000

function emit() {
  timers = [...timers]
  listeners.forEach(l => l())
}

export const remaining = (t: Timer, now = Date.now()) => (t.endsAt ? Math.max(0, t.endsAt - now) : t.left)

// Browsers only allow sound after a tap, so the audio is set up when a timer starts.
function unlockAudio() {
  try {
    audio ??= new AudioContext()
    void audio.resume()
  } catch {
    // No sound; the timer still vibrates and shows as done.
  }
}

function beep() {
  navigator.vibrate?.([300, 150, 300])
  if (!audio) return
  for (let i = 0; i < 3; i++) {
    const at = audio.currentTime + i * 0.3
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.25, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.2)
    osc.connect(gain).connect(audio.destination)
    osc.start(at)
    osc.stop(at + 0.2)
  }
}

function tick() {
  const now = Date.now()
  for (const t of timers) {
    if (t.endsAt && t.endsAt <= now) {
      t.endsAt = null
      t.left = 0
      t.doneAt = now
      lastBeep = 0
    }
  }
  // Keeps ringing every few seconds for a minute, or until dismissed.
  if (timers.some(t => t.doneAt && now - t.doneAt < RING_FOR) && now - lastBeep >= BEEP_EVERY) {
    lastBeep = now
    beep()
  }
  if (!timers.some(t => t.endsAt || (t.doneAt && now - t.doneAt < RING_FOR))) stopTicking()
  emit()
}

function startTicking() {
  ticker ??= window.setInterval(tick, 500)
}

function stopTicking() {
  window.clearInterval(ticker)
  ticker = undefined
}

export function startTimer(label: string, seconds: number) {
  unlockAudio()
  const total = seconds * 1000
  timers.push({ id: nextId++, label, total, endsAt: Date.now() + total, left: total, doneAt: null })
  startTicking()
  emit()
}

export function toggleTimer(id: number) {
  const t = timers.find(x => x.id === id)
  if (!t || t.doneAt) return
  if (t.endsAt) {
    t.left = remaining(t)
    t.endsAt = null
  } else {
    unlockAudio()
    t.endsAt = Date.now() + t.left
    startTicking()
  }
  emit()
}

export function removeTimer(id: number) {
  timers = timers.filter(t => t.id !== id)
  emit()
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useTimers = () => useSyncExternalStore(subscribe, () => timers)

// 125000 -> "2:05"; 3725000 -> "1:02:05"
export function clock(ms: number): string {
  const s = Math.ceil(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}
