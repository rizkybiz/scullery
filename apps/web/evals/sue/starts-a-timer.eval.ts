import { defineEval } from 'eve/evals'
import { savedChili } from './fixtures.ts'

export default defineEval({
  description: 'Starts a timer of the length asked for.',
  async test(t) {
    const session = await t.session({ stubs: savedChili() })
    const turn = await session.send('Set a timer for 5 minutes for the rice.')
    turn.expectOk()
    turn.calledTool('set_timer', { input: { seconds: 300 } })
  },
})
