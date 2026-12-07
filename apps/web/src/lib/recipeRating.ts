import { recipesInJsonLd } from './recipeJsonLd.ts'

// How a recipe site's readers rated a recipe, as the site states it in the page's data.
export type Rating = { value: number; count: number | null }

// The rating of the first Recipe in a page that states one on a five-star scale, or null. The
// numbers are the site's own claim, so they are checked for range and shape, nothing more.
export function ratingFromHtml(html: string): Rating | null {
  for (const recipe of recipesInJsonLd(html)) {
    const rating = recipe['aggregateRating']
    if (typeof rating !== 'object' || rating === null || Array.isArray(rating)) continue
    const stated = rating as Record<string, unknown>
    const best = number(stated['bestRating'])
    if (best !== null && best !== 5) continue // another scale: not comparable
    const value = number(stated['ratingValue'])
    if (value === null || value < 0 || value > 5) continue
    const count = number(stated['ratingCount'] ?? stated['reviewCount'])
    return {
      value: Math.round(value * 10) / 10,
      count: count !== null && count >= 0 ? Math.round(count) : null,
    }
  }
  return null
}

function number(value: unknown): number | null {
  const parsed = typeof value === 'string' ? Number(value.replace(/,/g, '')) : value
  return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : null
}
