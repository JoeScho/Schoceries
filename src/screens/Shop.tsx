import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Celebration } from '../components/Celebration'
import { Check } from '../components/Check'
import { Emoji } from '../components/Emoji'
import { FieldTools } from '../components/FieldTools'
import { RecipeImage } from '../components/RecipeImage'
import { SettingsButton } from '../components/SettingsButton'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import {
  addManualItem, clearAll, clearChecked, deleteItems, deleteMeals, restoreSnapshot, setChecked, setItemCategory, setItemTotal,
  type Snapshot,
} from '../data/shop'
import { setCategoryOverride } from '../data/household'
import { CATEGORIES, CATEGORY_BY_ID } from '../lib/categories'
import { formatQty } from '../lib/ingredients'
import { mealsOnShop, qtyStep, totalQty } from '../lib/list'
import { pixelEmojiUrl } from '../lib/pixelEmoji'
import { useTheme } from '../lib/theme'
import type { Household, PlanEntry, Recipe, ShopItem } from '../types'
import { Loading } from './Recipes'
import { RegularsSheet } from './RegularsSheet'

export function Shop({
  household, items, plan, recipes, onOpenRecipe, onSettings, settingsAlert,
}: {
  household: Household
  items: ShopItem[] | null
  plan: PlanEntry[]
  recipes: Recipe[] | null
  onOpenRecipe: (id: string) => void
  onSettings: () => void
  settingsAlert: boolean
}) {
  const toast = useToast()
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<ShopItem | null>(null)
  const [regulars, setRegulars] = useState(false)
  // The item whose tick finished the shop: it ticks without animating, so only the celebration plays.
  const [finishingId, setFinishingId] = useState<string | null>(null)
  const recipeById = useMemo(() => new Map((recipes ?? []).map(r => [r.id, r])), [recipes])
  const [celebrating, setCelebrating] = useState(false)
  const endCelebration = useCallback(() => setCelebrating(false), [])
  // Meals with ingredients still to buy; planned meals from an earlier shop live on the Week tab only.
  const linked = useMemo(() => mealsOnShop(plan, items), [plan, items])
  const undoable = (message: string) => (snap: Snapshot) => toast(message, { label: 'Undo', onClick: () => restoreSnapshot(household.id, snap) })

  // Celebrate the moment the last item gets ticked, not when opening a list that's already done.
  const wasComplete = useRef<boolean | null>(null)
  useEffect(() => {
    if (!items) return
    const complete = items.length > 0 && items.every(i => i.checked)
    if (complete && wasComplete.current === false) setCelebrating(true)
    wasComplete.current = complete
  }, [items])

  // Items still to buy come first, by aisle; ticked ones move to their own list below, also by aisle.
  const [toBuy, ticked] = useMemo(() => {
    const byAisle = (list: ShopItem[]) => CATEGORIES.map(cat => ({
      cat,
      items: list
        .filter(i => (CATEGORY_BY_ID[i.category] ? i.category : 'misc') === cat.id)
        .sort((a, b) => a.name.localeCompare(b.name)),
    })).filter(g => g.items.length > 0)
    return [byAisle((items ?? []).filter(i => !i.checked)), byAisle((items ?? []).filter(i => i.checked))]
  }, [items])

  if (!items) return <div className="screen"><Loading /></div>

  // Every tick says what was ticked, with an Undo, since it's easy to tap the wrong line.
  const toggle = (item: ShopItem) => {
    const ticking = !item.checked
    const finishing = ticking && items.every(i => i.checked || i.id === item.id)
    setFinishingId(finishing ? item.id : null)
    setChecked(household.id, item.id, ticking)
    if (ticking) toast(`Ticked ${item.name}`, { label: 'Undo', onClick: () => setChecked(household.id, item.id, false) })
  }

  // A plain function, not a component, so React keeps each aisle (and its animations) between renders.
  const aisle = ({ cat, items: list }: { cat: (typeof CATEGORIES)[number]; items: ShopItem[] }, section: string) => (
    <motion.section className="cat" key={`${section}-${cat.id}`} layout>
      <motion.div className="cat-head" style={{ '--cat': cat.color } as CSSProperties} layout>
        <Emoji>{cat.emoji}</Emoji> {cat.label}
        <span className="count">{list.length}</span>
      </motion.div>
      <motion.div className="items" layout>
        <AnimatePresence initial={false}>
          {list.map(item => {
            const qty = totalQty(item)
            return (
              <motion.div
                key={item.id}
                layout
                className={`item ${item.checked ? 'checked' : ''}`}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0, x: 60 }}
                transition={{ type: 'spring', damping: 26, stiffness: 300 }}
                onClick={() => toggle(item)}
              >
                <Check on={item.checked} instant={item.id === finishingId} />
                <span className="name">{item.name}</span>
                {qty !== null && <span className="qty">{formatQty(qty, item.unit)}</span>}
                <button className="more" aria-label="Item options" onClick={e => { e.stopPropagation(); setEditing(item) }}>⋯</button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </motion.div>
    </motion.section>
  )

  const done = items.filter(i => i.checked).length
  const total = items.length

  const add = async () => {
    const value = text.trim()
    if (!value) return
    setText('')
    await addManualItem(household, value)
  }

  return (
    <div className="screen">
      <div className="screen-header">
        <h1>Shop</h1>
        <div className="row">
          {total > 0 && <Progress done={done} total={total} />}
          <SettingsButton onClick={onSettings} alert={settingsAlert} />
        </div>
      </div>

      {linked.length > 0 && (
        <>
          <h3 style={{ margin: '0 0 8px 4px' }}>Meals this shop</h3>
          <div className="meals">
            <AnimatePresence>
              {linked.map(p => (
                <motion.div
                  key={p.id}
                  className="meal"
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                >
                  <button style={{ display: 'block', width: '100%', textAlign: 'left' }} onClick={() => onOpenRecipe(p.recipeId)}>
                    <RecipeImage src={recipeById.get(p.recipeId)?.image ?? p.image} seed={p.recipeId} />
                    <div className="info">
                      <div>{p.title}</div>
                      <span className="subtle">{p.portions} portions</span>
                    </div>
                  </button>
                  <button
                    className="x"
                    aria-label={`Remove ${p.title}`}
                    onClick={() => deleteMeals(household, [p]).then(undoable(`Removed ${p.title}`))}
                  >
                    ✕
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}

      <form className="add-item" onSubmit={e => { e.preventDefault(); add() }}>
        <FieldTools value={text} onChange={setText}>
          <input placeholder="Add an item, e.g. 2 lemons" value={text} onChange={e => setText(e.target.value)} enterKeyHint="done" />
        </FieldTools>
        <motion.button className="btn mint" type="submit" disabled={!text.trim()} whileTap={text.trim() ? { scale: 0.9 } : undefined} aria-label="Add">＋</motion.button>
      </form>
      <button className="btn small ghost regulars-btn" onClick={() => setRegulars(true)}>
        <Emoji>🔁</Emoji> Weekly regulars
      </button>

      {total === 0 ? (
        <motion.div className="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <motion.span className="big emo" animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}><Emoji>🛒</Emoji></motion.span>
          <h2>Your list is empty</h2>
          <p className="subtle">Add recipes from the Recipes tab, or type items above.</p>
        </motion.div>
      ) : (
        <LayoutGroup>
          {toBuy.map(group => aisle(group, 'buy'))}
          {ticked.length > 0 && (
            <>
              <motion.hr className="ticked-divider" layout />
              <motion.div className="ticked-list" layout aria-label="Ticked items">
                {ticked.map(group => aisle(group, 'ticked'))}
              </motion.div>
            </>
          )}
        </LayoutGroup>
      )}

      {total > 0 && (
        <div className="row" style={{ justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
          {done > 0 && (
            <button className="btn small ghost" onClick={() => clearChecked(household.id, items).then(undoable(`Cleared ${done} ticked`))}>
              Clear ticked ({done})
            </button>
          )}
          <button
            className="btn small ghost"
            onClick={async () => {
              if (!confirm('Start a new shop? This clears the whole list and the meals.')) return
              await clearAll(household.id, items, plan)
              toast('Fresh list ✨')
            }}
          >
            Start new shop
          </button>
        </div>
      )}

      <Celebration show={celebrating} onDone={endCelebration} />
      <RegularsSheet open={regulars} onClose={() => setRegulars(false)} household={household} items={items} />

      <Sheet open={!!editing} onClose={() => setEditing(null)}>
        {editing && (
          <>
            <h2 style={{ textTransform: 'capitalize' }}>{editing.name}</h2>
            {Object.keys(editing.contributions).length > 0 && (
              <p className="subtle" style={{ marginTop: -8 }}>
                For: {Object.keys(editing.contributions).map(id => plan.find(p => p.id === id)?.title ?? recipeById.get(id)?.title ?? 'a recipe').join(', ')}
              </p>
            )}
            <QtyEditor household={household} item={items.find(i => i.id === editing.id) ?? editing} />
            <h3 style={{ margin: '12px 0 10px' }}>Move to aisle</h3>
            <div className="cat-grid">
              {CATEGORIES.map(c => (
                <motion.button
                  key={c.id}
                  whileTap={{ scale: 0.92 }}
                  className={`cat-option ${editing.category === c.id ? 'current' : ''}`}
                  style={{ '--cat': c.color } as CSSProperties}
                  onClick={async () => {
                    setEditing(null)
                    await Promise.all([
                      setItemCategory(household.id, editing.id, c.id),
                      setCategoryOverride(household, editing.name, c.id),
                    ])
                    toast(`${c.emoji} ${editing.name} will go in ${c.label} from now on`)
                  }}
                >
                  <span className="e"><Emoji>{c.emoji}</Emoji></span>
                  {c.label}
                </motion.button>
              ))}
            </div>
            <button
              className="btn block ghost danger"
              style={{ marginTop: 20 }}
              onClick={() => { setEditing(null); deleteItems(household.id, [editing]).then(undoable(`Removed ${editing.name}`)) }}
            >
              Remove from list
            </button>
          </>
        )}
      </Sheet>
    </div>
  )
}

// Sets the line's total; the difference from the recipe amounts is stored as the manual part.
function QtyEditor({ household, item }: { household: Household; item: ShopItem }) {
  const qty = totalQty(item) ?? 0
  const step = qtyStep(item.unit)
  const set = (total: number) => setItemTotal(household.id, item, Math.max(0, total))
  return (
    <div className="stepper" style={{ margin: '8px 0 4px' }}>
      <motion.button whileTap={{ scale: 0.85 }} disabled={qty <= 0} onClick={() => set(qty - step)} aria-label="Less">−</motion.button>
      <motion.span key={qty} className="value" initial={{ scale: 1.3, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }}>
        {qty > 0 ? formatQty(qty, item.unit) : '–'}
      </motion.span>
      <motion.button whileTap={{ scale: 0.85 }} onClick={() => set(qty + step)} aria-label="More">+</motion.button>
    </div>
  )
}

function Progress({ done, total }: { done: number; total: number }) {
  const r = 20
  const c = 2 * Math.PI * r
  const pct = total ? done / total : 0
  const glyph = pct === 1 ? '🎉' : '🛒'
  const pixel = useTheme().pixelEmoji ? pixelEmojiUrl(glyph) : null
  return (
    <div className="progress">
      <span className="subtle" style={{ fontWeight: 'var(--w-strong)' }}>{done}/{total}</span>
      <svg width="52" height="52" viewBox="0 0 52 52">
        <circle cx="26" cy="26" r={r} fill="none" stroke="var(--line)" strokeWidth="7" />
        <motion.circle
          cx="26" cy="26" r={r} fill="none" stroke="var(--ok)" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={c}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transform="rotate(-90 26 26)"
          transition={{ type: 'spring', damping: 20 }}
        />
        {pixel
          ? <image className="emo" href={pixel} x="17" y="17" width="18" height="18" style={{ imageRendering: 'pixelated' }} />
          : <text className="emo" x="26" y="31" textAnchor="middle" fontSize="16">{glyph}</text>}
      </svg>
    </div>
  )
}
