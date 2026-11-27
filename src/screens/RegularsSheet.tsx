import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Check } from '../components/Check'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { addRegular, removeRegular } from '../data/household'
import { addManualItem } from '../data/shop'
import { regularsOnList } from '../lib/list'
import type { Household, ShopItem } from '../types'

// The things bought every week. All start ticked, apart from any already on the list.
export function RegularsSheet({
  open, onClose, household, items,
}: { open: boolean; onClose: () => void; household: Household; items: ShopItem[] | null }) {
  const toast = useToast()
  const regulars = household.regulars
  const onList = useMemo(() => regularsOnList(regulars, items), [regulars, items])
  const [unticked, setUnticked] = useState<Set<string>>(new Set())
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  // Reset each time it opens, like adding a recipe to the shop.
  useEffect(() => {
    if (!open) return
    setUnticked(new Set(onList))
    setText('')
    setBusy(false)
    // Only on opening: the list changing underneath shouldn't undo someone's choices.
  }, [open])

  const chosen = regulars.filter(r => !unticked.has(r))
  const toggle = (r: string) => setUnticked(s => { const n = new Set(s); n.has(r) ? n.delete(r) : n.add(r); return n })

  const addNew = async () => {
    const value = text.trim()
    if (!value) return
    setText('')
    if (regulars.some(r => r.toLowerCase() === value.toLowerCase())) return
    await addRegular(household, value)
  }

  const confirm = async () => {
    setBusy(true)
    try {
      for (const r of chosen) await addManualItem(household, r)
      toast(`Added ${chosen.length} regular${chosen.length === 1 ? '' : 's'} 🛒`)
      onClose()
    } catch {
      toast('Couldn’t add them. Try again.')
      setBusy(false)
    }
  }

  return (
    <Sheet open={open} onClose={onClose}>
      <h2>Weekly regulars</h2>
      <p className="subtle" style={{ marginTop: -8 }}>Things you buy every week. Untick anything you don't need this time.</p>

      {regulars.length > 0 && (
        <div className="row" style={{ marginBottom: 6 }}>
          <span className="spacer" />
          <button className="text-btn" onClick={() => setUnticked(chosen.length < regulars.length ? new Set() : new Set(regulars))}>
            {chosen.length < regulars.length ? 'Select all' : 'Select none'}
          </button>
        </div>
      )}
      <ul className="ing-list" style={{ marginBottom: 14 }}>
        <AnimatePresence initial={false}>
          {regulars.map(r => {
            const on = !unticked.has(r)
            return (
              <motion.li
                key={r}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onClick={() => toggle(r)}
                style={{ cursor: 'pointer' }}
              >
                <Check on={on} />
                <span className="txt" style={{ opacity: on ? 1 : 0.5, fontWeight: 'var(--w-strong)' }}>{r}</span>
                {onList.has(r) && <span className="staple-tag">On list</span>}
                <button
                  className="text-btn"
                  aria-label={`Stop buying ${r} every week`}
                  onClick={e => { e.stopPropagation(); removeRegular(household, r) }}
                >
                  ✕
                </button>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {regulars.length === 0 && <p className="subtle" style={{ textAlign: 'center' }}>Nothing yet. Add bananas, milk, bread or whatever goes in every week.</p>}

      <form className="add-item" onSubmit={e => { e.preventDefault(); addNew() }}>
        <input placeholder="Add a regular, e.g. 6 bananas" value={text} onChange={e => setText(e.target.value)} enterKeyHint="done" />
        <button className="btn small" type="submit" disabled={!text.trim()}>Add</button>
      </form>

      <button className="btn block" disabled={busy || chosen.length === 0} onClick={confirm}>
        {busy ? 'Adding…' : `Add ${chosen.length} item${chosen.length === 1 ? '' : 's'} to shop`}
      </button>
    </Sheet>
  )
}
