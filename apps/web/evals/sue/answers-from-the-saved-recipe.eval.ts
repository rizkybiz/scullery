import { defineEval } from 'eve/evals'
import { includes, satisfies } from 'eve/evals/expect'
import { savedChili, UUID } from './fixtures.ts'

export default defineEval({
  description: 'Gives the saved ingredients, and never shows the recipe id.',
  async test(t) {
    const session = await t.session({ stubs: savedChili() })
    const turn = await session.send('What goes in my weeknight chili?')
    turn.expectOk()
    turn.calledTool('get_recipe')
    t.check(turn.reply, includes(/kidney beans/i))
    t.check(turn.reply, includes(/ground beef/i))
    t.check(
      turn.reply ?? '',
      satisfies((reply: string) => !UUID.test(reply), 'does not show a recipe id'),
    )
  },
})
