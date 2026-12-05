import type { Role } from '@/lib/auth/roles.ts'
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

// The admin's view of the list, revoked entries included. Not cached, like everything here:
// the page must show who has access now.
export async function listAllowedUsers(): Promise<AllowedUser[]> {
  const { data, response } = await getApi().GET('/allowed-users')
  if (!data) throw new Error(`Could not load the allowed list (${response.status})`)
  return data.users ?? []
}

// allowUser adds an email with a role, or lets a revoked one back in with it. Someone who
// already has access is left as they were: the returned entry shows what is stored.
export async function allowUser(email: string, addedBy: string, role: Role): Promise<AllowedUser> {
  const { data, response } = await getApi().POST('/allowed-users', {
    body: { email, added_by: addedBy, role },
  })
  if (!data) throw new Error(`Could not add to the allowed list (${response.status})`)
  return data
}

// setUserRole changes what someone may do. False when they no longer have access.
export async function setUserRole(id: string, role: Role): Promise<boolean> {
  const { data, response } = await getApi().PATCH('/allowed-users/{id}', {
    params: { path: { id } },
    body: { role },
  })
  if (response.status === 404) return false
  if (!data) throw new Error(`Could not change the role (${response.status})`)
  return true
}

// currentUser is someone's entry as it is now, or null when they have no access.
export async function currentUser(email: string): Promise<AllowedUser | null> {
  const { data, response } = await getApi().POST('/allowed-users/current', { body: { email } })
  if (response.status === 403) return null
  if (!data) throw new Error(`Could not check access (${response.status})`)
  return data
}

// revokeUser takes access away. Someone already revoked (a 404) is the outcome asked for.
export async function revokeUser(id: string): Promise<void> {
  const { response } = await getApi().DELETE('/allowed-users/{id}', { params: { path: { id } } })
  if (!response.ok && response.status !== 404) {
    throw new Error(`Could not revoke (${response.status})`)
  }
}
