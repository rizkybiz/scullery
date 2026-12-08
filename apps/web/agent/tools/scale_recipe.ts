import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { readSavedRecipe } from '../lib/readSavedRecipe.ts'
import { scaleLine } from '../lib/scaleIngredients.ts'

export default defineTool({
  description:
    "Work out a saved recipe's ingredient amounts for a different number of servings. Returns the scaled ingredient lines. It does not change the saved recipe, and cooking times and steps stay as saved.",
  inputSchema: z.object({ id: z.uuid(), servings: z.number().positive().max(1000) }),
  async execute({ id, servings }, ctx) {
    const recipe = await readSavedRecipe(id, ctx)
    if (!recipe.servings)
      throw new Error('This recipe has no saved number of servings to scale from.')
    const factor = servings / recipe.servings
    return {
      title: recipe.title,
      saved_servings: recipe.servings,
      servings,
      ingredients: recipe.ingredients.map((ingredient) => ({
        section: ingredient.section,
        line: scaleLine(ingredient, factor),
      })),
      reminder:
        "Amounts only. Pan sizes, cooking times and seasoning to taste may need a cook's judgment.",
    }
  },
})
