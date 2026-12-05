import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { readSavedRecipe } from '../lib/readSavedRecipe.ts'

export default defineTool({
  description:
    'Read one saved recipe: its ingredients, steps, step timers and notes. Get the id from search_recipes.',
  inputSchema: z.object({ id: z.uuid() }),
  async execute({ id }, ctx) {
    const recipe = await readSavedRecipe(id, ctx)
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
  },
})
