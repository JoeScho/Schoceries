import { describe, expect, it } from 'vitest'
import { parseShare } from './share'

const share = (params: Record<string, string>) => parseShare(new URLSearchParams(params))

describe('parseShare', () => {
  it('fetches a shared recipe website', () => {
    expect(share({ url: 'https://www.bbcgoodfood.com/recipes/lentil-soup' })).toEqual({ kind: 'link', url: 'https://www.bbcgoodfood.com/recipes/lentil-soup' })
  })

  it('finds the link inside shared text, as Chrome on Android sends it', () => {
    expect(share({ title: 'Lentil soup', text: 'Lentil soup https://www.bbcgoodfood.com/recipes/lentil-soup' }))
      .toEqual({ kind: 'link', url: 'https://www.bbcgoodfood.com/recipes/lentil-soup' })
  })

  it('opens the caption form for an Instagram link, which comes without the caption', () => {
    expect(share({ text: 'https://www.instagram.com/reel/C7Z0eouqBSX/?igsh=abc' }))
      .toEqual({ kind: 'caption', caption: '', link: 'https://www.instagram.com/reel/C7Z0eouqBSX/?igsh=abc' })
  })

  it('reads shared caption text as a caption, keeping any link', () => {
    const caption = 'Pesto gnocchi\nIngredients:\n1 pack gnocchi\n1 courgette\nMethod:\n1. Fry it'
    expect(share({ text: `${caption}\nhttps://www.instagram.com/p/abc/` })).toEqual({ kind: 'caption', caption, link: 'https://www.instagram.com/p/abc/' })
    expect(share({ text: caption })).toEqual({ kind: 'caption', caption, link: null })
  })

  it('ignores an empty share', () => {
    expect(share({})).toBeNull()
    expect(share({ title: ' ' })).toBeNull()
  })
})
