import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { webAddress } from '../../src/lib/utils.ts'

// Sue cannot import anything herself. This only says which link to put in the import form: the
// chat opens the new-recipe page with it filled in (useSueToolResults), and the person clicks
// Import, checks the draft and saves, through the same Server Actions as always.
export default defineTool({
  description:
    'Open the new-recipe page with a recipe link ready to import. The person still presses Import and saves. Use the link exactly as search_online_recipes gave it.',
  inputSchema: z.object({ link: z.string().max(2000) }),
  async execute({ link }) {
    const address = webAddress(link)
    if (!address) throw new Error('That is not a web link.')
    return { link: address }
  },
})
