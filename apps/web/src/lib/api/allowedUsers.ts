import { getApi } from './client.ts'
import type { components } from './schema.d.ts'

export type AllowedUser = components['schemas']['AllowedUser']

// recordSignIn asks the API whether a Google sign-in may come in. The API checks the email is
// on the allowed list and not revoked, and pins the Google id at the first sign-in (a later
// sign-in with a different id for the same email is refused). Returns the entry, or null when
// the answer is no. Not cached: the answer must be current.
export async function recordSignIn(email: string, googleSub: string): Promise<AllowedUser | null> {
  const { data, response } = await getApi().POST('/allowed-users/sign-in', {
    body: { email, google_sub: googleSub },
  })
  if (response.status === 403) return null
  if (!data) throw new Error(`Could not check the Google sign-in (${response.status})`)
  return data
}
