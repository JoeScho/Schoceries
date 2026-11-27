import { describe, expect, it } from 'vitest'
import { durationMinutes, extractRecipe } from './extract'

const page = (body: string) => `<html><head>${body}</head><body></body></html>`

describe('extractRecipe', () => {
  it('reads a Recipe inside a Yoast-style @graph', () => {
    const ld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebPage', name: 'Page' },
        {
          '@type': ['Recipe'],
          name: 'Chicken &amp; Leek Pie',
          image: [{ '@type': 'ImageObject', url: '/img/pie.jpg' }],
          recipeYield: ['4', '4 servings'],
          recipeIngredient: ['500g chicken', '2 leeks, <b>sliced</b>'],
          recipeInstructions: [
            { '@type': 'HowToSection', name: 'Filling', itemListElement: [{ '@type': 'HowToStep', text: 'Cook the chicken.' }] },
            { '@type': 'HowToStep', text: 'Bake for 30 mins.' },
          ],
        },
      ],
    }
    const r = extractRecipe(page(`<script type="application/ld+json">${JSON.stringify(ld)}</script>`), 'https://example.com/pie')
    expect(r.title).toBe('Chicken & Leek Pie')
    expect(r.image).toBe('https://example.com/img/pie.jpg')
    expect(r.servings).toBe('4 4 servings')
    expect(r.ingredients).toEqual(['500g chicken', '2 leeks, sliced'])
    expect(r.steps).toEqual(['Cook the chicken.', 'Bake for 30 mins.'])
  })

  it('splits a single instruction string on newlines', () => {
    const ld = { '@type': 'Recipe', name: 'Toast', recipeIngredient: ['bread'], recipeInstructions: 'Toast bread.\nButter it.' }
    const r = extractRecipe(page(`<script type="application/ld+json">${JSON.stringify(ld)}</script>`), 'https://x.com')
    expect(r.steps).toEqual(['Toast bread.', 'Butter it.'])
  })

  it('falls back to microdata', () => {
    const html = `<div itemscope itemtype="http://schema.org/Recipe">
      <h1 itemprop="name">Soup</h1>
      <span itemprop="recipeYield">Serves 2</span>
      <li itemprop="recipeIngredient">1 leek</li>
      <div itemprop="recipeInstructions"><ol><li>Chop</li><li>Simmer</li></ol></div>
    </div>`
    const r = extractRecipe(html, 'https://x.com')
    expect(r).toMatchObject({ title: 'Soup', servings: 'Serves 2', ingredients: ['1 leek'], steps: ['Chop', 'Simmer'] })
  })

  it('returns title and image only when there is no recipe data', () => {
    const r = extractRecipe(page('<meta property="og:title" content="Blog post"><meta property="og:image" content="https://x.com/a.jpg">'), 'https://x.com')
    expect(r).toMatchObject({ title: 'Blog post', image: 'https://x.com/a.jpg', ingredients: [], steps: [] })
  })

  it('reads the total time, or adds up prep and cook time', () => {
    const ld = (extra: object) => page(`<script type="application/ld+json">${JSON.stringify({ '@type': 'Recipe', name: 'X', ...extra })}</script>`)
    expect(extractRecipe(ld({ totalTime: 'PT1H30M', prepTime: 'PT5M' }), 'https://x.com').totalTime).toBe(90)
    expect(extractRecipe(ld({ prepTime: 'PT15M', cookTime: 'PT40M' }), 'https://x.com').totalTime).toBe(55)
    expect(extractRecipe(ld({}), 'https://x.com').totalTime).toBeNull()
  })

  it('reads microdata times from the content attribute', () => {
    const html = `<div itemscope itemtype="http://schema.org/Recipe"><h1 itemprop="name">Soup</h1>
      <meta itemprop="prepTime" content="PT10M"><time itemprop="cookTime" datetime="PT20M">20 mins</time></div>`
    expect(extractRecipe(html, 'https://x.com').totalTime).toBe(30)
  })
})

describe('durationMinutes', () => {
  it('parses ISO 8601 durations into minutes', () => {
    expect(durationMinutes('PT45M')).toBe(45)
    expect(durationMinutes('P0DT2H0M')).toBe(120)
    expect(durationMinutes('PT1H0M30S')).toBe(61)
    expect(durationMinutes(['PT20M'])).toBe(20)
  })

  it('ignores empty, zero and non-ISO values', () => {
    expect(durationMinutes('PT0M')).toBeNull()
    expect(durationMinutes('20 minutes')).toBeNull()
    expect(durationMinutes(undefined)).toBeNull()
  })
})
