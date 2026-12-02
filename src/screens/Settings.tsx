import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { signOut, type User } from 'firebase/auth'
import { auth } from '../firebase'
import { Check } from '../components/Check'
import { Emoji } from '../components/Emoji'
import { FieldTools } from '../components/FieldTools'
import { useToast } from '../components/Toast'
import { restoreRecipes, tidyAllRecipes } from '../data/recipes'
import {
  addMember, addStaple, removeMember, removeStaple, renameHousehold, setInspirationSites, switchHousehold,
} from '../data/household'
import { isIos, isStandalone, useInstallPrompt } from '../lib/install'
import { normaliseName } from '../lib/ingredients'
import { DEFAULT_SITES, hostOf, siteFromInput } from '../lib/sites'
import { SCALES, setScaleShown, useScales } from '../lib/scales'
import { setTheme, THEMES, useTheme } from '../lib/theme'
import type { Household, Recipe } from '../types'

interface Invite { id: string; name: string; ownerEmail: string }

const AVATAR_COLOURS = ['var(--coral)', 'var(--grape)', 'var(--sky)', 'var(--mint)', 'var(--orange)']

export function Settings({
  user, household, invites, recipes, onBack,
}: { user: User; household: Household; invites: Invite[]; recipes: Recipe[] | null; onBack: () => void }) {
  const toast = useToast()
  const theme = useTheme()
  const scales = useScales()
  const { available, install } = useInstallPrompt()
  const [email, setEmail] = useState('')
  const [staple, setStaple] = useState('')
  const [name, setName] = useState(household.name)
  const [tidying, setTidying] = useState(false)
  const [staplesOpen, setStaplesOpen] = useState(false)
  const [sitesOpen, setSitesOpen] = useState(false)
  const [siteName, setSiteName] = useState('')
  const [siteUrl, setSiteUrl] = useState('')
  const sites = household.inspirationSites
  const sitesAreDefault = JSON.stringify(sites) === JSON.stringify(DEFAULT_SITES)
  const isOwner = household.ownerUid === user.uid
  const me = (user.email ?? '').toLowerCase()

  const invite = async () => {
    const value = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(value)) { toast('That email doesn’t look right'); return }
    await addMember(household, value)
    setEmail('')
    const link = window.location.origin
    const message = `I've added you to our shopping list on Schoceries. Sign in with this Google account (${value}): ${link}`
    if (navigator.share) {
      navigator.share({ title: 'Join our shopping list', text: message }).catch(() => {})
    } else {
      window.location.href = `mailto:${value}?subject=${encodeURIComponent('Join our shopping list')}&body=${encodeURIComponent(message)}`
    }
    toast(`${value} can now sign in and see everything`)
  }

  const tidyRecipes = async () => {
    if (!recipes) return
    setTidying(true)
    try {
      const before = await tidyAllRecipes(household.id, recipes)
      if (!before.length) toast('Every recipe is already tidy ✨')
      else toast(`Tidied ${before.length} recipe${before.length === 1 ? '' : 's'} ✨`, { label: 'Undo', onClick: () => restoreRecipes(household.id, before) })
    } catch {
      toast('Couldn’t tidy the recipes. Try again.')
    } finally {
      setTidying(false)
    }
  }

  const addSite = async () => {
    const site = siteFromInput(siteName, siteUrl)
    if (!site) { toast('That doesn’t look like a web address'); return }
    if (sites.some(s => s.url === site.url)) { toast(`${site.name} is already on the list`); return }
    setSiteName('')
    setSiteUrl('')
    await setInspirationSites(household, [...sites, site])
  }

  const removeSite = async (url: string) => {
    const before = sites
    const gone = sites.find(s => s.url === url)
    await setInspirationSites(household, sites.filter(s => s.url !== url))
    toast(`Removed ${gone?.name ?? 'site'}`, { label: 'Undo', onClick: () => setInspirationSites(household, before) })
  }

  const addStapleItem = async () => {
    const value = normaliseName(staple)
    if (!value) return
    setStaple('')
    await addStaple(household, value)
  }

  return (
    <motion.div className="screen" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}>
      <div className="screen-header">
        <button className="icon-btn" onClick={onBack} aria-label="Back">←</button>
        <h1 style={{ flex: 1 }}>Settings</h1>
        <button className="text-btn" onClick={() => signOut(auth)}>Sign out</button>
      </div>

      <AnimatePresence>
        {invites.map(inv => (
          <motion.div key={inv.id} className="card section invite" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <h3 style={{ marginBottom: 6 }}><Emoji>💌</Emoji> You've been invited</h3>
            <p style={{ margin: '0 0 12px' }}>{inv.ownerEmail} shared “{inv.name}” with you.</p>
            <button className="btn small" onClick={() => switchHousehold(user.uid, inv.id)}>Switch to this list</button>
          </motion.div>
        ))}
      </AnimatePresence>

      {!isStandalone() && (
        <div className="card section promo">
          <h3 style={{ marginBottom: 6 }}><Emoji>📲</Emoji> Put Schoceries on your home screen</h3>
          {available ? (
            <button className="btn small grape" onClick={install}>Install app</button>
          ) : isIos() ? (
            <p style={{ margin: 0 }}>In Safari, tap the Share button, then <b>Add to Home Screen</b>.</p>
          ) : (
            <p style={{ margin: 0 }}>Open your browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>
          )}
        </div>
      )}

      <div className="card section">
        <h3 style={{ marginBottom: 6 }}><Emoji>🎨</Emoji> Look</h3>
        <p className="subtle" style={{ marginTop: 0 }}>Changes how the app looks on this device only.</p>
        <div className="theme-list" role="radiogroup" aria-label="Look">
          {THEMES.map(t => (
            <button
              key={t.value}
              role="radio"
              aria-checked={theme.value === t.value}
              className={`theme-choice ${theme.value === t.value ? 'on' : ''}`}
              onClick={() => setTheme(t.value)}
            >
              <span className="theme-swatch" style={{ background: t.swatch[0] }}>
                <i style={{ background: t.swatch[1] }} />
                <i style={{ background: t.swatch[2] }} />
              </span>
              <span className="theme-name">{t.label}<small>{t.blurb}</small></span>
              <span className="theme-tick" aria-hidden>✓</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card section">
        <h3 style={{ marginBottom: 6 }}><Emoji>📊</Emoji> Recipe scores</h3>
        <p className="subtle" style={{ marginTop: 0 }}>Which scores show on recipes and in Order by, on this device only.</p>
        {SCALES.map(s => {
          const on = scales.includes(s.value)
          return (
            <button key={s.value} className="scale-choice" role="switch" aria-checked={on} onClick={() => setScaleShown(s.value, !on)}>
              <Check on={on} />
              <span>{s.label}<small>{s.blurb}</small></span>
            </button>
          )
        })}
      </div>

      <div className="card section">
        <h3 style={{ marginBottom: 10 }}><Emoji>🏡</Emoji> Household</h3>
        <form className="add-item" style={{ marginBottom: 6 }} onSubmit={e => { e.preventDefault(); renameHousehold(household, name.trim() || household.name); toast('Renamed') }}>
          <input value={name} onChange={e => setName(e.target.value)} />
          {name !== household.name && <button className="btn small" type="submit">Save</button>}
        </form>

        {household.memberEmails.map((m, i) => (
          <div className="member" key={m}>
            <span className="avatar" style={{ background: AVATAR_COLOURS[i % AVATAR_COLOURS.length] }}>{m[0].toUpperCase()}</span>
            <span style={{ flex: 1, fontWeight: 'var(--w-mid)', wordBreak: 'break-all' }}>
              {m}
              {m === household.ownerEmail && <span className="subtle" style={{ fontSize: 13 }}> · owner</span>}
              {m === me && <span className="subtle" style={{ fontSize: 13 }}> · you</span>}
            </span>
            {m !== household.ownerEmail && (isOwner || m === me) && (
              <button
                className="text-btn danger"
                onClick={() => confirm(m === me ? 'Leave this household?' : `Remove ${m}?`) && removeMember(household, m)}
              >
                {m === me ? 'Leave' : 'Remove'}
              </button>
            )}
          </div>
        ))}

        <p className="subtle" style={{ margin: '12px 0 8px' }}>Share recipes and the list with someone by adding their Google email.</p>
        <form className="add-item" style={{ marginBottom: 0 }} onSubmit={e => { e.preventDefault(); invite() }}>
          <FieldTools value={email} onChange={setEmail}>
            <input type="email" inputMode="email" placeholder="partner@gmail.com" value={email} onChange={e => setEmail(e.target.value)} />
          </FieldTools>
          <button className="btn small grape" type="submit">Invite</button>
        </form>
      </div>

      <div className="card section">
        <button className="section-toggle" onClick={() => setStaplesOpen(o => !o)} aria-expanded={staplesOpen}>
          <h3><Emoji>⭐</Emoji> Cupboard staples <span className="subtle" style={{ fontSize: 14 }}>({household.staples.length})</span></h3>
          <motion.span className="chevron" animate={{ rotate: staplesOpen ? 180 : 0 }} aria-hidden>▾</motion.span>
        </button>
        <AnimatePresence initial={false}>
          {staplesOpen && (
            <motion.div
              key="staples"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              style={{ overflow: 'hidden' }}
            >
              <p className="subtle" style={{ marginTop: 6 }}>These start unticked when you add a recipe to the shop. You can still tick them if you've run out.</p>
              <form className="add-item" onSubmit={e => { e.preventDefault(); addStapleItem() }}>
                <input placeholder="e.g. soy sauce" value={staple} onChange={e => setStaple(e.target.value)} />
                <button className="btn small mint" type="submit" disabled={!staple.trim()}>Add</button>
              </form>
              <div className="staple-chips">
                <AnimatePresence>
                  {[...household.staples].sort().map(s => (
                    <motion.span key={s} className="staple-chip" layout initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                      {s}
                      <button aria-label={`Remove ${s}`} onClick={() => removeStaple(household, s)}>✕</button>
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="card section">
        <button className="section-toggle" onClick={() => setSitesOpen(o => !o)} aria-expanded={sitesOpen}>
          <h3><Emoji>💡</Emoji> Inspiration sites <span className="subtle" style={{ fontSize: 14 }}>({sites.length})</span></h3>
          <motion.span className="chevron" animate={{ rotate: sitesOpen ? 180 : 0 }} aria-hidden>▾</motion.span>
        </button>
        <AnimatePresence initial={false}>
          {sitesOpen && (
            <motion.div
              key="sites"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              style={{ overflow: 'hidden' }}
            >
              <p className="subtle" style={{ marginTop: 6 }}>The sites listed under “Looking for inspiration” when adding a recipe. Sites with a recipe card import best.</p>
              <div className="site-list" style={{ marginBottom: 12 }}>
                <AnimatePresence initial={false}>
                  {sites.map(site => (
                    <motion.div key={site.url} className="site" layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                      <span style={{ minWidth: 0 }}>
                        <strong>{site.name}</strong>
                        <small>{hostOf(site.url)}</small>
                      </span>
                      <button className="text-btn" aria-label={`Remove ${site.name}`} onClick={() => removeSite(site.url)}>✕</button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
              <form onSubmit={e => { e.preventDefault(); addSite() }}>
                <input placeholder="Name, e.g. Mob" value={siteName} onChange={e => setSiteName(e.target.value)} style={{ marginBottom: 8 }} />
                <div className="add-item" style={{ marginBottom: 6 }}>
                  <input type="url" inputMode="url" placeholder="Web address, e.g. mob.co.uk" value={siteUrl} onChange={e => setSiteUrl(e.target.value)} />
                  <button className="btn small mint" type="submit" disabled={!siteUrl.trim()}>Add</button>
                </div>
              </form>
              {!sitesAreDefault && (
                <button className="text-btn" onClick={() => confirm('Go back to the suggested sites? Your changes to this list will be lost.') && setInspirationSites(household, DEFAULT_SITES)}>
                  Use the suggested sites
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="card section">
        <h3 style={{ marginBottom: 6 }}><Emoji>🧹</Emoji> Tidy recipes</h3>
        <p className="subtle" style={{ marginTop: 0 }}>
          Writes units, fractions and capitals the same way in every recipe, converts cups and ounces to metric, uses British names, and takes out coriander. New imports are tidied this way already.
        </p>
        <motion.button className="btn block" onClick={tidyRecipes} disabled={!recipes?.length || tidying} whileTap={{ scale: 0.97 }}>
          {tidying ? 'Tidying…' : `Tidy up all ${recipes?.length ?? ''} recipes`}
        </motion.button>
      </div>
    </motion.div>
  )
}
