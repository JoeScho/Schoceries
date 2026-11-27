// Recipe times are stored in minutes and shown as "45 mins" or "1 hr 30 mins".
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const mins = m ? `${m} min${m === 1 ? '' : 's'}` : ''
  if (!h) return mins
  return `${h} hr${h === 1 ? '' : 's'}${mins ? ` ${mins}` : ''}`
}
