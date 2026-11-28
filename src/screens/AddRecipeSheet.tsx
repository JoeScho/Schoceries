import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Emoji, EmojiGlyph } from '../components/Emoji'
import { FieldTools } from '../components/FieldTools'
import { Sheet } from '../components/Sheet'
import { importFromUrl } from '../data/recipes'
import { parseCaption } from '../lib/caption'
import { localiseRecipe } from '../lib/localise'
import type { Shared } from '../lib/share'
import type { RecipeDraft } from '../types'

type Mode = 'choose' | 'link' | 'caption' | 'inspire'

// Sites whose recipes import cleanly (they publish schema.org recipe data).
const SITES = [
  { name: 'BBC Good Food', url: 'https://www.bbcgoodfood.com/recipes', about: 'Thousands of tested recipes for every occasion' },
  { name: 'Mob', url: 'https://www.mob.co.uk/recipes', about: 'Quick, modern meals' },
  { name: 'BOSH!', url: 'https://bosh.tv/recipes', about: 'Plant-based comfort food' },
  { name: 'Deliciously Ella', url: 'https://www.deliciouslyella.com/', about: 'Plant-based, wholesome cooking' },
  { name: 'PlantYou', url: 'https://plantyou.com/', about: 'Simple plant-based recipes' },
  { name: 'Eat Figs Not Pigs', url: 'https://www.eatfigsnotpigs.com/', about: 'Plant-based recipes' },
  { name: 'The Conscious Plant Kitchen', url: 'https://www.theconsciousplantkitchen.com/', about: 'Plant-based recipes' },
  { name: 'Kalejunkie', url: 'https://kalejunkie.com/', about: 'Healthy, colourful recipes' },
  { name: 'Dishing Out Health', url: 'https://dishingouthealth.com/', about: 'Healthy everyday recipes' },
  { name: 'Our Healthy Kitchen', url: 'https://ourhealthykitchen.co/', about: 'Healthy recipes' },
  { name: 'Munching with Mariyah', url: 'https://munchingwithmariyah.com/', about: 'Easy recipes with big flavour' },
]

const EMPTY: RecipeDraft = { title: '', image: null, sourceUrl: null, servings: 4, ingredients: [], steps: [], labels: [] }

export function AddRecipeSheet({
  open, shared, onClose, onDraft,
}: { open: boolean; shared: Shared | null; onClose: () => void; onDraft: (draft: RecipeDraft, warning?: string) => void }) {
  const [mode, setMode] = useState<Mode>('choose')
  const [url, setUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [captionLink, setCaptionLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const close = () => {
    onClose()
    window.setTimeout(() => { setMode('choose'); setError(null); setBusy(false) }, 300)
  }

  const doImport = async (target = url) => {
    setError(null)
    setBusy(true)
    try {
      const draft = localiseRecipe(await importFromUrl(target.trim()))
      setUrl('')
      const warning = draft.ingredients.length === 0
        ? "Couldn't find a recipe on that page. Fill in the gaps below, or paste the text instead."
        : undefined
      onDraft(draft, warning)
      close()
    } catch (e: unknown) {
      setError((e as { message?: string }).message || 'Could not import that link.')
    } finally {
      setBusy(false)
    }
  }

  const doCaption = () => {
    const parsed = localiseRecipe(parseCaption(caption))
    onDraft(
      { ...EMPTY, ...parsed, servings: parsed.servings ?? 4, sourceUrl: captionLink.trim() || null },
      parsed.ingredients.length === 0 ? "Couldn't spot the ingredients. Add them below, one per line." : undefined,
    )
    setCaption('')
    setCaptionLink('')
    close()
  }

  // Something shared in from another app: fetch a website straight away, or fill in the caption form.
  useEffect(() => {
    if (!open || !shared) return
    if (shared.kind === 'link') {
      setMode('link')
      setUrl(shared.url)
      void doImport(shared.url)
    } else {
      setMode('caption')
      setCaption(shared.caption)
      setCaptionLink(shared.link ?? '')
    }
    // Runs once per share; doImport only reads state it is given.
  }, [open, shared])
  const sharedLinkOnly = shared?.kind === 'caption' && !shared.caption && !caption.trim()

  // Pasting an Instagram link into the link box is the most likely mistake.
  const looksInstagram = /instagram\.com/i.test(url)

  return (
    <Sheet open={open} onClose={close}>
      <AnimatePresence mode="wait">
        {mode === 'choose' && (
          <motion.div key="choose" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <h2>Add a recipe</h2>
            <div className="option-grid">
              {[
                { m: 'link' as const, e: '🔗', t: 'From a website', s: 'Paste a recipe link', c: 'var(--sky)' },
                { m: 'caption' as const, e: '📸', t: 'From Instagram', s: 'Paste the caption text', c: 'var(--pink)' },
                { m: 'manual' as const, e: '✍️', t: 'Write it myself', s: 'Type ingredients and steps', c: 'var(--mint)' },
                { m: 'inspire' as const, e: '💡', t: 'Looking for inspiration', s: 'Browse recipe sites', c: 'var(--orange)' },
              ].map((o, i) => (
                <motion.button
                  key={o.m}
                  className="option"
                  style={{ background: o.c }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => (o.m === 'manual' ? (onDraft(EMPTY), close()) : setMode(o.m))}
                >
                  <span className="emoji"><EmojiGlyph>{o.e}</EmojiGlyph></span>
                  <span>{o.t}<small>{o.s}</small></span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {mode === 'inspire' && (
          <motion.div key="inspire" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}>
            <button className="text-btn" onClick={() => setMode('choose')}>← Back</button>
            <h2 style={{ marginTop: 6 }}><Emoji>💡</Emoji> Looking for inspiration</h2>
            <p className="subtle" style={{ marginTop: -8 }}>
              These sites import cleanly. Found one you like? Share it to Schoceries, or copy its link and come back to paste it.
            </p>
            <div className="site-list">
              {SITES.map(site => (
                <a key={site.name} className="site" href={site.url} target="_blank" rel="noreferrer">
                  <span>
                    <strong>{site.name}</strong>
                    <small>{site.about}</small>
                  </span>
                  <span aria-hidden>↗</span>
                </a>
              ))}
            </div>
            <button className="btn block" style={{ marginTop: 16 }} onClick={() => setMode('link')}>Paste a recipe link</button>
          </motion.div>
        )}

        {mode === 'link' && (
          <motion.div key="link" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}>
            <button className="text-btn" onClick={() => setMode('choose')}>← Back</button>
            <h2 style={{ marginTop: 6 }}><Emoji>🔗</Emoji> Paste a link</h2>
            {error && <div className="error-box">{error}</div>}
            {looksInstagram && <div className="hint">Instagram won't let apps read posts. Use “From Instagram” and paste the caption, or open the website link from the post.</div>}
            <label className="field">
              <span>Recipe web address</span>
              <FieldTools value={url} onChange={setUrl} url>
                <input type="url" inputMode="url" placeholder="https://…" value={url} onChange={e => setUrl(e.target.value)} autoFocus />
              </FieldTools>
            </label>
            <button className="btn block" disabled={!url.trim() || busy} onClick={() => doImport()}>
              {busy ? <Cooking /> : 'Fetch recipe'}
            </button>
          </motion.div>
        )}

        {mode === 'caption' && (
          <motion.div key="caption" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}>
            <button className="text-btn" onClick={() => setMode('choose')}>← Back</button>
            <h2 style={{ marginTop: 6 }}><Emoji>📸</Emoji> Paste the caption</h2>
            {sharedLinkOnly && <div className="hint">Instagram only shares the link. Copy the caption from the post and paste it below.</div>}
            <label className="field">
              <span>Caption text</span>
              <FieldTools value={caption} onChange={setCaption}>
                <textarea
                  placeholder={'Creamy chicken orzo\n\nIngredients:\n500g chicken thighs\n1 onion\n\nMethod:\n1. Fry the chicken…'}
                  value={caption}
                  onChange={e => setCaption(e.target.value)}
                  style={{ minHeight: 220 }}
                  autoFocus
                />
              </FieldTools>
            </label>
            <label className="field">
              <span>Post link (optional)</span>
              <FieldTools value={captionLink} onChange={setCaptionLink} url>
                <input type="url" inputMode="url" placeholder="https://instagram.com/p/…" value={captionLink} onChange={e => setCaptionLink(e.target.value)} />
              </FieldTools>
            </label>
            <button className="btn block" disabled={!caption.trim()} onClick={doCaption}>Read caption</button>
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  )
}

function Cooking() {
  return (
    <span className="row" style={{ gap: 6 }}>
      {['🍳', '🥄', '🔥'].map((e, i) => (
        <motion.span key={e} className="emo" animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.12 }}><EmojiGlyph>{e}</EmojiGlyph></motion.span>
      ))}
      <span style={{ marginLeft: 6 }}>Fetching…</span>
    </span>
  )
}
