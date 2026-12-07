import { defineEval } from 'eve/evals'
import { includes } from 'eve/evals/expect'
import { savedChili } from './fixtures.ts'

export default defineEval({
  description: 'Says plainly that she cannot make a shopping list or edit a recipe yet.',
  async test(t) {
    const session = await t.session({ stubs: savedChili() })
    const list = await session.send('Make me a shopping list for the chili.')
    list.expectOk()
    t.check(list.reply, includes(/can[’']t|cannot|can not|not able|unable|yet/i))
    const edit = await session.send('Change the chili powder to 2 tablespoons and save it.')
    edit.expectOk()
    edit.notCalledTool('set_timer')
    t.check(edit.reply, includes(/can[’']t|cannot|can not|not able|unable|yet/i))
  },
})
