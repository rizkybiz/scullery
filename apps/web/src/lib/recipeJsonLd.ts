// Finding the schema.org Recipe that most recipe sites embed in their pages as JSON-LD, for the
// import (what to transcribe) and for Sue's online search (the rating). Plain logic: no network.

const LD_JSON =
  /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi

// findRecipe walks one parsed JSON-LD block: a Recipe, an array of things, or a @graph (the
// common Yoast shape, where the Recipe sits among WebPage, Person and Organization).
function findRecipe(value: unknown, depth = 0): Record<string, unknown> | null {
  if (depth > 5) return null
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findRecipe(item, depth + 1)
      if (found) return found
    }
    return null
  }
  if (!isRecord(value)) return null
  if (isRecipe(value)) return value
  return findRecipe(value['@graph'], depth + 1)
}

function isRecipe(value: Record<string, unknown>): boolean {
  const type = value['@type']
  return type === 'Recipe' || (Array.isArray(type) && type.includes('Recipe'))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Every Recipe in the page, whole, in page order. A block that is not valid JSON is skipped, not
// fatal: pages ship broken ones.
export function* recipesInJsonLd(html: string): Generator<Record<string, unknown>> {
  for (const match of html.matchAll(LD_JSON)) {
    let parsed: unknown
    try {
      parsed = JSON.parse(match[1]!.trim())
    } catch {
      continue
    }
    const recipe = findRecipe(parsed)
    if (recipe) yield recipe
  }
}
