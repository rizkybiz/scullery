import type { Recipe } from '../../src/lib/api/recipes.ts'

// A saved recipe as Sue reads it: the fields that matter, with the ids of its parts left out.
// The same shape comes from get_recipe and from the page context, so she reads both alike.
export function recipeForModel(recipe: Recipe) {
  return {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description,
    servings: recipe.servings,
    yield: recipe.yield_text,
    prep_minutes: recipe.prep_minutes,
    cook_minutes: recipe.cook_minutes,
    ingredients: recipe.ingredients.map(({ section, raw_text, optional }) => ({
      section,
      line: raw_text,
      optional,
    })),
    steps: recipe.steps.map(({ section, instruction, timer_seconds }) => ({
      section,
      instruction,
      timer_seconds,
    })),
    notes: recipe.notes,
  }
}
