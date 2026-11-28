// The recipe sites listed under "Looking for inspiration". Each household can edit its own list.

export interface InspirationSite {
  name: string
  url: string
  about?: string
}

// Suggested to start with: they publish schema.org recipe data, so their recipes import cleanly.
export const DEFAULT_SITES: InspirationSite[] = [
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

export const hostOf = (url: string) => {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

// What someone typed in Settings, as a site: "mob.co.uk" becomes https://mob.co.uk/, and a blank
// name becomes the address. Only web addresses are allowed, since these open as links.
export function siteFromInput(name: string, address: string): InspirationSite | null {
  const raw = address.trim()
  if (!raw) return null
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`
  let url: URL
  try { url = new URL(withScheme) } catch { return null }
  if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) return null
  return { name: name.trim() || hostOf(url.toString()), url: url.toString() }
}
