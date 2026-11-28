import { describe, expect, it } from 'vitest'
import { DEFAULT_SITES, siteFromInput } from './sites'

describe('siteFromInput', () => {
  it('keeps the name and a full web address', () => {
    expect(siteFromInput('Mob', 'https://www.mob.co.uk/recipes')).toEqual({ name: 'Mob', url: 'https://www.mob.co.uk/recipes' })
  })

  it('adds https:// when it is left off', () => {
    expect(siteFromInput('Mob', 'mob.co.uk')).toEqual({ name: 'Mob', url: 'https://mob.co.uk/' })
  })

  it('names a site after its address when no name is given', () => {
    expect(siteFromInput('  ', 'https://www.bbcgoodfood.com/recipes')).toEqual({ name: 'bbcgoodfood.com', url: 'https://www.bbcgoodfood.com/recipes' })
  })

  it('rejects things that are not web addresses', () => {
    expect(siteFromInput('x', '')).toBeNull()
    expect(siteFromInput('x', 'not a site')).toBeNull()
    expect(siteFromInput('x', 'javascript:alert(1)')).toBeNull()
    expect(siteFromInput('x', 'ftp://example.com')).toBeNull()
  })
})

describe('DEFAULT_SITES', () => {
  it('are all https addresses with names', () => {
    for (const s of DEFAULT_SITES) {
      expect(s.name).toBeTruthy()
      expect(new URL(s.url).protocol).toBe('https:')
    }
  })
})
