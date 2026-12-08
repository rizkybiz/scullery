import { gateway } from '@ai-sdk/gateway'
import { generateText } from 'ai'
import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { fetchPage, PageFetchError } from '../../src/lib/net/fetchPage.ts'
import { ratingFromHtml } from '../../src/lib/recipeRating.ts'
import { webAddress } from '../../src/lib/utils.ts'

const MAX_OPTIONS = 5
// Reading a rating is a nicety: a slow or blocking site just shows without one.
const RATING_TIMEOUT_MS = 5000

// Finds recipes on the web through AI Gateway's Perplexity search, in English. Only titles and
// addresses come back from the search: the page excerpts are other people's text and stay out of
// Sue's context, so a page cannot give her instructions. Each page is then fetched (with the
// import's guard against requests to private addresses) only to read the rating its site states.
// The person picks one, and importing still goes through the import form (prepare_import).
export default defineTool({
  description:
    'Search the web for English-language recipes the person does not have saved. Returns up to five options, each with a title, a site, a link and, when the site states one, a rating out of 5 with the number of ratings, and refusesImport when the site blocks automatic visits. Use only when they ask to find or look up a new recipe online. Pass the link unchanged to prepare_import.',
  inputSchema: z.object({ query: z.string().min(2).max(100) }),
  async execute({ query }, ctx) {
    if (!ctx.session.auth.current) throw new Error('Nobody is signed in.')
    const result = await generateText({
      model: 'openai/gpt-5-nano',
      prompt: `Search the web once for: ${query} recipe`,
      tools: {
        perplexity_search: gateway.tools.perplexitySearch({
          maxResults: 8,
          maxTokensPerPage: 256,
          searchLanguageFilter: ['en'],
        }),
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
      .slice(0, MAX_OPTIONS)
    return {
      options: await Promise.all(
        options.map(async (option) => ({ ...option, ...(await readPage(option.link)) })),
      ),
    }
  },
})

// What the page tells us: its rating, and whether the site refuses automatic visits (then the
// import cannot read it either, and the person has to open the link themselves).
async function readPage(link: string) {
  try {
    const page = await fetchPage(link, { timeoutMs: RATING_TIMEOUT_MS })
    return { rating: ratingFromHtml(page.html), refusesImport: false }
  } catch (error) {
    return { rating: null, refusesImport: error instanceof PageFetchError && error.refused }
  }
}
