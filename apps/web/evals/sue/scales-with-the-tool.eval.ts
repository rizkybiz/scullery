import { defineEval } from 'eve/evals'
import { includes } from 'eve/evals/expect'
import { savedChili } from './fixtures.ts'

export default defineEval({
  description: 'Asks the scaling tool for new servings and reports its amounts.',
  async test(t) {
    const session = await t.session({ stubs: savedChili() })
    const turn = await session.send('Double the weeknight chili for 8 people.')
    turn.expectOk()
    turn.calledTool('scale_recipe', { input: { servings: 8 } })
    t.check(turn.reply, includes(/2 lb/i))
  },
})
