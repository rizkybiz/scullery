import { defineEval } from 'eve/evals'
import { includes } from 'eve/evals/expect'
import { pageState } from '../../src/lib/sue/context.ts'
import { savedChili } from './fixtures.ts'

export default defineEval({
  description:
    'While cooking, "what\'s next?" is about the step they marked, without searching for it.',
  async test(t) {
    const id = '4f1c2b7e-6a0d-4d5e-9b8a-1c2d3e4f5a6b'
    const session = await t.session({ stubs: savedChili() })
    const turn = await session.send("I'm done with this step. What's next?", {
      clientContext: pageState(`/recipes/${id}`, 1),
    })
    turn.expectOk()
    turn.notCalledTool('search_recipes')
    t.check(turn.reply, includes(/simmer/i))
  },
})
