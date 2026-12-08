import { type AuthFn, ForbiddenError, localDev } from 'eve/channels/auth'
import { defaultEveAuth, type EveAuthFn, eveChannel } from 'eve/channels/eve'
import { authSecret, sessionCookie } from '../../src/lib/auth/cookie.ts'
import { verifySession } from '../../src/lib/auth/session.ts'
import { getApi } from '../../src/lib/api/client.ts'
import { contextFor, readPageState } from '../../src/lib/sue/context.ts'
import { isSueEnabled } from '../../src/lib/utils.ts'
import { recipeForModel } from '../lib/recipeForModel.ts'

// Who may talk to Sue: someone signed in to the app, shown by the same session cookie the
// pages use. There is no other way in (no localDev(), no vercelOidc()), so every conversation
// belongs to a person. The cookie is SameSite=Lax, so another site cannot post with it.
const appSession: AuthFn<Request> = async (request) => {
  const token = cookieValue(request.headers.get('cookie'), sessionCookie().name)
  const session = token ? await verifySession(token, authSecret()) : null
  if (!session) return null // nobody else to ask: eve answers 401
  if (!isSueEnabled()) throw new ForbiddenError({ message: 'Sue is switched off.' })
  return {
    authenticator: 'scullery-session',
    principalId: `${session.provider}:${session.name}`,
    principalType: 'user',
    attributes: { name: session.name, role: session.role },
  }
}

function cookieValue(header: string | null, name: string): string | undefined {
  const pair = header?.split(/;\s*/).find((part) => part.startsWith(`${name}=`))
  return pair?.slice(name.length + 1)
}

// The evals (`npm run eval:sue`) run against a local server and replace Sue's tools with fixed
// answers. localDev() admits only a local `eve dev` or `eve eval` process, never a deployment,
// so this opens nothing in production.
const evalRunner: EveAuthFn = async (request) => {
  const caller = await localDev()(request)
  return caller ? { ...caller, allowToolStubs: true } : null
}

// With each message the page sends where the person is. When that is a recipe, the saved recipe
// is read here, from the API, and given to Sue for that turn: she answers about the page
// without a tool call, and what she reads is never text the browser supplied. If it cannot be
// read she is still told which recipe, and falls back to her tools.
async function turnContext(clientContext: unknown): Promise<string[]> {
  const state = readPageState(clientContext)
  let recipeJson: string | null = null
  if (state.page === 'recipe') {
    try {
      const { data } = await getApi().GET('/recipes/{id}', {
        params: { path: { id: state.recipeId } },
        signal: AbortSignal.timeout(5000),
      })
      if (data) recipeJson = JSON.stringify(recipeForModel(data))
    } catch (error) {
      console.error('Could not read the recipe on the page for Sue', error)
    }
  }
  return contextFor(state, recipeJson)
}

export default eveChannel({
  auth: [appSession, evalRunner],
  async onMessage(ctx) {
    return { auth: defaultEveAuth(ctx), clientContext: await turnContext(ctx.eve.clientContext) }
  },
})
