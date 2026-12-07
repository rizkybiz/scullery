import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { readSavedRecipe } from '../lib/readSavedRecipe.ts'
import { recipeForModel } from '../lib/recipeForModel.ts'

export default defineTool({
  description:
    'Read one saved recipe: its ingredients, steps, step timers and notes. Get the id from search_recipes.',
  inputSchema: z.object({ id: z.uuid() }),
  async execute({ id }, ctx) {
    return recipeForModel(await readSavedRecipe(id, ctx))
  },
})
