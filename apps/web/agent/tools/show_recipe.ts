import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { readSavedRecipe } from '../lib/readSavedRecipe.ts'

// Opens a recipe's page for the person. The tool only confirms the recipe exists and returns its
// id: the pane in the browser does the navigating (see useSueOpensRecipes), and builds the
// address itself, so nothing the model writes becomes a link.
export default defineTool({
  description:
    "Open one saved recipe's page on the person's screen. Get the id from search_recipes.",
  inputSchema: z.object({ id: z.uuid() }),
  async execute({ id }, ctx) {
    const recipe = await readSavedRecipe(id, ctx)
    return { id: recipe.id, title: recipe.title }
  },
})
