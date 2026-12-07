import { gateway } from '@ai-sdk/gateway'
import { generateText } from 'ai'
import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { webAddress } from '../../src/lib/utils.ts'

// Finds recipes on the web through AI Gateway's Perplexity search. Only titles and addresses
// come back: the page excerpts are other people's text and stay out of Sue's context, so a page
// cannot give her instructions. The person picks one, and importing still goes through the
// import form (prepare_import), not through this tool.
export default defineTool({
  description:
    'Search the web for recipes the person does not have saved. Returns up to five options, each with a title, a site and a link. Use only when they ask to find or look up a new recipe online. Pass the link unchanged to prepare_import.',
  inputSchema: z.object({ query: z.string().min(2).max(100) }),
  async execute({ query }, ctx) {
    if (!ctx.session.auth.current) throw new Error('Nobody is signed in.')
    const result = await generateText({
      model: 'openai/gpt-5-nano',
      prompt: `Search the web once for: ${query} recipe`,
      tools: {
        perplexity_search: gateway.tools.perplexitySearch({ maxResults: 6, maxTokensPerPage: 256 }),
      },
      abortSignal: ctx.abortSignal,
    })
    const found = result.toolResults.flatMap((toolResult) => {
      const results = (toolResult.output as { results?: unknown } | undefined)?.results
      return Array.isArray(results) ? results : []
    })
    const options = found
      .map((item: { title?: unknown; url?: unknown }) => {
        const link = typeof item.url === 'string' ? webAddress(item.url) : null
        if (!link || typeof item.title !== 'string') return null
        return { title: item.title.slice(0, 100), site: new URL(link).hostname, link }
      })
      .filter((option) => option !== null)
      .slice(0, 5)
    return { options }
  },
})
