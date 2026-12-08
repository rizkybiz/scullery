import type { ToolContext } from 'eve/tools'
import { getApi } from '../../src/lib/api/client.ts'

// One saved recipe, for Sue's tools, as it is now. The pages' cached reads exist only inside
// Next, so this calls the API directly.
export async function readSavedRecipe(id: string, ctx: ToolContext) {
  if (!ctx.session.auth.current) throw new Error('Nobody is signed in.')
  const { data, response } = await getApi().GET('/recipes/{id}', {
    params: { path: { id } },
    signal: ctx.abortSignal,
  })
  if (response.status === 404) throw new Error('There is no saved recipe with that id.')
  if (!data) throw new Error(`Could not load the recipe (${response.status})`)
  return data
}
