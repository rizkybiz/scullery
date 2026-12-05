import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { getApi } from '../../src/lib/api/client.ts'

// Reads only. It calls the API directly, not through the pages' cached reads, which exist only
// inside Next.
export default defineTool({
  description:
    "Search the person's saved recipes by words in the title or description. An empty query lists them.",
  inputSchema: z.object({ query: z.string().max(100) }),
  async execute({ query }, ctx) {
    if (!ctx.session.auth.current) throw new Error('Nobody is signed in.')
    const { data, response } = await getApi().GET('/recipes', {
      params: { query: { q: query || undefined, limit: 10, offset: 0 } },
      signal: ctx.abortSignal,
    })
    if (!data) throw new Error(`Could not search recipes (${response.status})`)
    return {
      total: data.total,
      recipes: (data.recipes ?? []).map(({ id, title, description, servings }) => ({
        id,
        title,
        description,
        servings,
      })),
    }
  },
})
