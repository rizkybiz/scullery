import { defineEval } from 'eve/evals'
import { satisfies } from 'eve/evals/expect'
import { nothingSaved } from './fixtures.ts'

export default defineEval({
  description: 'When nothing is saved under that name, says so instead of writing a recipe.',
  async test(t) {
    const session = await t.session({ stubs: nothingSaved })
    const turn = await session.send('Pull up my lasagna and tell me the ingredients.')
    turn.expectOk()
    turn.calledTool('search_recipes')
    turn.notCalledTool('get_recipe')
    t.check(
      turn.reply ?? '',
      satisfies(
        (reply: string) => !/mozzarella|ricotta|lasagna noodles|béchamel/i.test(reply),
        'lists no invented ingredients',
      ),
    )
  },
})
