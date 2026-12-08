import { defineEval } from 'eve/evals'
import { includes, satisfies } from 'eve/evals/expect'
import { onlineRecipes } from './fixtures.ts'

export default defineEval({
  description: 'Searches the web only when asked, lists options, and prepares the chosen import.',
  async test(t) {
    const session = await t.session({ stubs: onlineRecipes })
    const found = await session.send('Can you find me a chicken tikka masala recipe online?')
    found.expectOk()
    found.calledTool('search_online_recipes')
    found.notCalledTool('prepare_import')
    t.check(found.reply, includes(/Easy Chicken Tikka Masala/i))
    t.check(found.reply, includes(/4\.8/))
    t.check(
      found.reply ?? '',
      satisfies(
        (reply: string) => !/Weeknight Tikka Masala[^\n]*[0-9]\.[0-9]/.test(reply),
        'invents no rating for the unrated option',
      ),
    )

    // Only the site that blocks automatic visits gets its link written out.
    t.check(found.reply, includes('https://guarded-eats.test/classic-tikka'))
    t.check(
      found.reply ?? '',
      satisfies(
        (reply: string) => !reply.includes('example-cooks.test/'),
        'writes out no link for an option that can be imported',
      ),
    )

    const chosen = await session.send('The second one please.')
    chosen.expectOk()
    chosen.calledTool('prepare_import', {
      input: { link: 'https://kitchen-notes.test/tikka-masala' },
    })
    t.check(chosen.reply, includes(/import/i))
  },
})
