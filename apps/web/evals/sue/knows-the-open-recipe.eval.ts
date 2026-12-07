import { defineEval } from 'eve/evals'
import { pageContext } from '../../src/lib/sueContext.ts'
import { savedChili } from './fixtures.ts'

export default defineEval({
  description: 'On a recipe page, "this recipe" means that recipe: no search, no asking which.',
  async test(t) {
    const id = '4f1c2b7e-6a0d-4d5e-9b8a-1c2d3e4f5a6b'
    const session = await t.session({ stubs: savedChili() })
    const turn = await session.send('Scale this recipe up to 8 servings.', {
      clientContext: pageContext(`/recipes/${id}`, new Map([[id, 'Weeknight Chili']])),
    })
    turn.expectOk()
    turn.calledTool('scale_recipe', { input: { id, servings: 8 } })
    turn.notCalledTool('search_recipes')
  },
})
