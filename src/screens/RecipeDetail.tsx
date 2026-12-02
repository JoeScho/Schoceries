import { AnimatePresence, motion } from 'motion/react'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Celebration } from '../components/Celebration'
import { Emoji } from '../components/Emoji'
import { labelColour } from '../components/LabelTabs'
import { RecipeImage } from '../components/RecipeImage'
import { ScoreBar } from '../components/ScoreBar'
import { Tabs } from '../components/Tabs'
import { CATEGORY_BY_ID, categorise } from '../lib/categories'
import { parseIngredient } from '../lib/ingredients'
import { isStaple } from '../lib/list'
import { raLabel, raScore } from '../lib/raScore'
import { useScales } from '../lib/scales'
import { classifyIngredient, currentMonth, scoreLabel, scoreRecipe, STATUS_LABEL } from '../lib/seasons'
import { annotateSteps, shortIngredient, type AnnotatedStep } from '../lib/stepParts'
import { formatMinutes } from '../lib/time'
import { startTimer } from '../lib/timers'
import { useWakeLock } from '../lib/wakeLock'
import type { Household, PlanEntry, Recipe } from '../types'

// The food diary app (a separate site on the same Firebase project). Unset hides the button.
const DIARY_URL = (import.meta.env.VITE_DIARY_URL as string | undefined)?.replace(/\/$/, '')

const STEP_COLOURS = ['var(--coral)', 'var(--grape)', 'var(--sky)', 'var(--mint)', 'var(--orange)', 'var(--pink)']

export function RecipeDetail({
  recipe, household, planEntry, onShop, fromWeek, onBack, onEdit, onDelete, onAddToShop, onRemoveFromShop, onCooked, onAllStepsDone, onToggleStaple,
}: {
  recipe: Recipe
  household: Household
  planEntry: PlanEntry | undefined
  onShop: boolean // the meal still has ingredients to buy on the list
  fromWeek: boolean
  onBack: () => void
  onEdit: () => void
  onDelete: () => void
  onAddToShop: () => void
  onRemoveFromShop: () => void
  onCooked: () => void
  onAllStepsDone: () => void // ticks the meal off on the week, if it's planned
  onToggleStaple: (name: string, staple: boolean) => void
}) {
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients')
  const [done, setDone] = useState<Set<number>>(new Set())
  const [menu, setMenu] = useState(false)
  const [month] = useState(currentMonth)
  const score = scoreRecipe(recipe.ingredients, month)
  const ra = useMemo(() => raScore(recipe.ingredients), [recipe.ingredients])
  const [raOpen, setRaOpen] = useState(false)
  const [sustainOpen, setSustainOpen] = useState(false)
  const scales = useScales()
  const annotated = useMemo(() => annotateSteps(recipe.ingredients, recipe.steps), [recipe.ingredients, recipe.steps])
  // In-season ingredients get their own heading; the rest keep their order below.
  const ingredientGroups = useMemo(() => {
    const rows = recipe.ingredients.map((text, i) => ({ text, i, season: classifyIngredient(text, month) }))
    const fresh = rows.filter(r => r.season?.status === 'in-season')
    if (!fresh.length) return [{ heading: null, rows }]
    return [
      { heading: 'In season now', rows: fresh },
      { heading: 'Everything else', rows: rows.filter(r => r.season?.status !== 'in-season') },
    ].filter(g => g.rows.length)
  }, [recipe.ingredients, month])

  // Ticking a step off brings the next one still to do into view.
  const stepRefs = useRef<(HTMLLIElement | null)[]>([])
  const toggleStep = (i: number) => {
    const ticking = !done.has(i)
    setDone(d => { const n = new Set(d); ticking ? n.add(i) : n.delete(i); return n })
    if (!ticking) return
    const next = recipe.steps.findIndex((_, j) => j > i && !done.has(j))
    if (next >= 0) window.setTimeout(() => stepRefs.current[next]?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120)
  }

  // Ticking the last step celebrates once.
  const [cooked, setCooked] = useState<string | null>(null)
  const endCooked = useCallback(() => setCooked(null), [])
  const allDone = recipe.steps.length > 0 && done.size === recipe.steps.length
  const wasAllDone = useRef(allDone)
  useEffect(() => {
    if (allDone && !wasAllDone.current) {
      setCooked(planEntry ? 'Every step done, and it’s ticked off on the week.' : 'Every step done. Enjoy!')
      onAllStepsDone()
    }
    wasAllDone.current = allDone
  }, [allDone, planEntry, onAllStepsDone])
  // Screen stays on while following the steps, so it doesn't lock mid-recipe.
  useWakeLock(tab === 'steps')
  const inShop = !!planEntry && onShop
  const cookNow = fromWeek && !!planEntry
  const host = (() => {
    try { return recipe.sourceUrl ? new URL(recipe.sourceUrl).hostname.replace(/^www\./, '') : null } catch { return null }
  })()

  return (
    <motion.div className="screen" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}>
      <div className="hero">
        <RecipeImage src={recipe.image} seed={recipe.id} />
        <div className="top">
          <button className="icon-btn" onClick={onBack} aria-label="Back">←</button>
          <div style={{ position: 'relative' }}>
            <button className="icon-btn" onClick={() => setMenu(m => !m)} aria-label="More">⋯</button>
            <AnimatePresence>
              {menu && (
                <motion.div
                  className="card"
                  style={{ position: 'absolute', right: 0, top: 52, padding: 8, minWidth: 150, zIndex: 5 }}
                  initial={{ opacity: 0, scale: 0.8, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                >
                  <button className="text-btn" style={{ display: 'block', width: '100%', textAlign: 'left', padding: 10 }} onClick={onEdit}><Emoji>✏️</Emoji> Edit</button>
                  <button className="text-btn danger" style={{ display: 'block', width: '100%', textAlign: 'left', padding: 10 }} onClick={() => confirm('Delete this recipe?') && onDelete()}><Emoji>🗑️</Emoji> Delete</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <h1 className="detail-title">{recipe.title}</h1>
      <div className="chips">
        {recipe.labels.filter(l => household.recipeLabels.includes(l)).map(l => (
          <span key={l} className="chip" style={{ background: labelColour(household.recipeLabels, l), color: 'var(--on-color)', boxShadow: 'none', borderColor: 'transparent' }}>{l}</span>
        ))}
        {recipe.servings && <span className="chip"><Emoji>🍽️</Emoji> Serves {recipe.servings}</span>}
        {recipe.totalTime ? <span className="chip"><Emoji>⏱️</Emoji> {formatMinutes(recipe.totalTime)}</span> : null}
        {host && <a className="chip" href={recipe.sourceUrl!} target="_blank" rel="noreferrer"><Emoji>🔗</Emoji> {host}</a>}
        {DIARY_URL && (
          <a className="chip" href={`${DIARY_URL}/log?recipe=${encodeURIComponent(recipe.id)}`} target="_blank" rel="noreferrer">
            <Emoji>📓</Emoji> Log in food diary
          </a>
        )}
        {inShop && <span className="chip ok"><Emoji>🛒</Emoji> In shop · {planEntry.portions} portions</span>}
      </div>

      <Tabs
        id="recipe"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'ingredients', label: `Ingredients (${recipe.ingredients.length})` },
          { value: 'steps', label: `Steps (${recipe.steps.length})` },
        ]}
      />

      <AnimatePresence mode="wait">
        {tab === 'ingredients' ? (
          <motion.ul key="ing" className="ing-list" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            {recipe.ingredients.length === 0 && <p className="subtle">No ingredients yet.</p>}
            {recipe.ingredients.length > 0 && scales.includes('sustainability') && (
              <li className="score-row">
                {/* Tapping the score shows which produce was in season, out of season or imported. */}
                <button
                  className="score-toggle"
                  onClick={() => setSustainOpen(o => !o)}
                  aria-expanded={sustainOpen}
                  disabled={!score.scored}
                >
                  <ScoreBar value={score.score} label={scoreLabel(score)} inline />
                  <span className="subtle">
                    {scoreLabel(score)}
                    {score.scored > 0 && <span className="score-chevron" aria-hidden>{sustainOpen ? '▴' : '▾'}</span>}
                  </span>
                </button>
                {sustainOpen && score.scored > 0 && (
                  <span className="score-why">
                    {score.byStatus['in-season'].length > 0 && <>British and in season: {score.byStatus['in-season'].join(', ')}. </>}
                    {score.byStatus.imported.length > 0 && <>Imported: {score.byStatus.imported.join(', ')}. </>}
                    {score.byStatus['out-of-season'].length > 0 && <>Out of season here: {score.byStatus['out-of-season'].join(', ')}. </>}
                    In-season produce counts in full, imports count half and out-of-season produce counts nothing.
                  </span>
                )}
              </li>
            )}
            {recipe.ingredients.length > 0 && scales.includes('ra-friendly') && (
              <li className="score-row">
                {/* Tapping the score shows what helped and what counted against it. */}
                <button
                  className="score-toggle"
                  onClick={() => setRaOpen(o => !o)}
                  aria-expanded={raOpen}
                  disabled={!ra.scored}
                >
                  <ScoreBar value={ra.score / 10} label={raLabel(ra)} inline />
                  <span className="subtle">
                    {raLabel(ra)}
                    {ra.scored && <span className="score-chevron" aria-hidden>{raOpen ? '▴' : '▾'}</span>}
                  </span>
                </button>
                {raOpen && ra.scored && (
                  <span className="score-why">
                    {ra.helps.length > 0 && <>Helps: {ra.helps.join(', ')}. </>}
                    {ra.hurts.length > 0 && <>Counts against: {ra.hurts.join(', ')}. </>}
                    A rough guide based on Mediterranean-style eating.
                  </span>
                )}
              </li>
            )}
            {ingredientGroups.map(group => (
              <Fragment key={group.heading ?? 'all'}>
                {group.heading && <li className="ing-heading">{group.heading}</li>}
                {group.rows.map(({ text, i, season }) => {
                  const p = parseIngredient(text)
                  const staple = isStaple(p.name, household.staples)
                  const cat = CATEGORY_BY_ID[categorise(p.name, household.categoryOverrides)]
                  return (
                    <motion.li key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.025 }}>
                      <span className="dot" style={{ '--cat': cat.color } as CSSProperties} />
                      <span className="txt">{text}</span>
                      {season && season.status !== 'in-season' && <span className={`season-tag ${season.status}`}>{STATUS_LABEL[season.status]}</span>}
                      <button
                        className="staple-tag"
                        style={staple ? undefined : { background: 'transparent', color: 'var(--ink-soft)', border: '2px dashed var(--line)' }}
                        onClick={() => onToggleStaple(p.name, !staple)}
                        title={staple ? 'Cupboard staple: left off the shop by default' : 'Mark as cupboard staple'}
                      >
                        {staple ? '★ Staple' : '☆ Staple'}
                      </button>
                    </motion.li>
                  )
                })}
              </Fragment>
            ))}
          </motion.ul>
        ) : (
          <motion.ol key="steps" className="steps" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            {recipe.steps.length === 0 && <p className="subtle">No steps yet.</p>}
            {recipe.steps.map((s, i) => (
              <motion.li
                key={i}
                ref={el => { stepRefs.current[i] = el }}
                className={done.has(i) ? 'done' : ''}
                onClick={() => toggleStep(i)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: done.has(i) ? 0.45 : 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                whileTap={{ scale: 0.98 }}
              >
                <span className="num" style={{ background: STEP_COLOURS[i % STEP_COLOURS.length] }}>{done.has(i) ? '✓' : i + 1}</span>
                <span className="body"><StepBody step={annotated[i]} fallback={s} timerLabel={`${recipe.title} · step ${i + 1}`} household={household} /></span>
              </motion.li>
            ))}
            {recipe.steps.length > 0 && <p className="subtle" style={{ textAlign: 'center', fontSize: 14 }}>Tap a step to tick it off, or a ⏱ time to start a timer.</p>}
          </motion.ol>
        )}
      </AnimatePresence>

      {(cookNow || inShop) && (
        <div className="row" style={{ justifyContent: 'center', marginTop: 18, flexWrap: 'wrap' }}>
          {cookNow && <button className="btn small ghost" onClick={onAddToShop}><Emoji>🛒</Emoji> {inShop ? 'Update in shop' : 'Add to shop'}</button>}
          {inShop && <button className="btn small ghost danger" onClick={onRemoveFromShop}>Remove from shop</button>}
        </div>
      )}

      <Celebration show={!!cooked} onDone={endCooked} title="Cooked" message={cooked ?? ''} emoji="🍽️" />

      <div style={{ height: 80 }} />
      <div className="sticky-cta">
        {cookNow ? (
          <motion.button className="btn block mint" onClick={onCooked} whileTap={{ scale: 0.97 }} initial={{ y: 80 }} animate={{ y: 0 }} transition={{ type: 'spring', delay: 0.2 }}>
            <Emoji>🍳</Emoji> Cooked!
          </motion.button>
        ) : (
          <motion.button className="btn block" onClick={onAddToShop} whileTap={{ scale: 0.97 }} initial={{ y: 80 }} animate={{ y: 0 }} transition={{ type: 'spring', delay: 0.2 }}>
            <Emoji>🛒</Emoji> {inShop ? 'Update in shop' : 'Add to shop'}
          </motion.button>
        )}
      </div>
    </motion.div>
  )
}

// A step with the ingredients it uses along the top, and times you can tap to start a timer.
function StepBody({ step, fallback, timerLabel, household }: { step: AnnotatedStep | undefined; fallback: string; timerLabel: string; household: Household }) {
  if (!step) return <>{fallback}</>
  return (
    <>
      {step.ingredients.length > 0 && (
        <span className="step-ings">
          {step.ingredients.map(line => {
            const cat = CATEGORY_BY_ID[categorise(parseIngredient(line).name, household.categoryOverrides)]
            return <span key={line} style={{ '--cat': cat.color } as CSSProperties}>{shortIngredient(line)}</span>
          })}
        </span>
      )}
      {step.parts.map((p, i) =>
        p.kind === 'text' ? (
          <span key={i}>{p.text}</span>
        ) : (
          <button
            key={i}
            className="step-timer"
            onClick={e => { e.stopPropagation(); startTimer(timerLabel, p.seconds) }}
            aria-label={`Start a timer for ${p.text}`}
          >
            ⏱ {p.text}
          </button>
        ),
      )}
    </>
  )
}
