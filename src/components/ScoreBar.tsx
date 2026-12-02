// Fills from the left to the score (0–1). The gradient is sized to the whole track,
// so a low score stops in the red and only a high one reaches the green.
export function ScoreBar({ value, label, inline }: { value: number; label: string; inline?: boolean }) {
  const pct = Math.round(value * 100)
  return (
    <div className={inline ? 'score-bar inline' : 'score-bar'} role="img" aria-label={label}>
      {pct > 0 && (
        <div
          className="score-fill"
          style={{ width: `${pct}%`, backgroundSize: `${10000 / pct}% 100%`, borderRadius: pct === 100 ? 0 : undefined }}
        />
      )}
    </div>
  )
}
