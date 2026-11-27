import { AnimatePresence, motion } from 'motion/react'
import { clock, remaining, removeTimer, toggleTimer, useTimers } from '../lib/timers'

// Running timers, shown on every screen above the bottom bar.
export function TimerTray() {
  const timers = useTimers()
  return (
    <div className="timer-tray" aria-live="polite">
      <AnimatePresence>
        {timers.map(t => {
          const done = !!t.doneAt
          const paused = !done && !t.endsAt
          return (
            <motion.div
              key={t.id}
              className={`timer-pill ${done ? 'done' : ''} ${paused ? 'paused' : ''}`}
              layout
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: done ? [1, 1.05, 1] : 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={done ? { scale: { repeat: Infinity, duration: 0.8 } } : undefined}
            >
              <button
                className="timer-main"
                onClick={() => (done ? removeTimer(t.id) : toggleTimer(t.id))}
                aria-label={done ? `Dismiss ${t.label}` : paused ? `Resume ${t.label}` : `Pause ${t.label}`}
              >
                <span className="timer-time">{done ? 'Done!' : clock(remaining(t))}</span>
                <span className="timer-label">{paused ? 'Paused · ' : ''}{t.label}</span>
              </button>
              {!done && <button className="timer-x" onClick={() => removeTimer(t.id)} aria-label={`Cancel ${t.label}`}>✕</button>}
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
