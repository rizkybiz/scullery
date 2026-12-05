'use server'

import { refresh } from 'next/cache'
import { allowUser, listAllowedUsers, revokeUser, setUserRole } from '@/lib/api/allowedUsers.ts'
import { audit } from '@/lib/audit.ts'
import { requireAdmin } from '@/lib/auth/dal.ts'
import { isRole } from '@/lib/auth/roles.ts'
import type { Session } from '@/lib/auth/session.ts'
import { isReadOnly, READ_ONLY_MESSAGE } from '@/lib/utils.ts'

// What the user forms get back: an error, or null when the change was made (and initially).
export type UsersState = { error: string } | null

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const OWN_ENTRY = 'You can’t change your own access. Ask another admin.'

// An admin who signed in with Google is on the list themselves. Letting them demote or revoke
// that entry would lock them out by one click.
async function isOwnEntry(session: Session, id: string): Promise<boolean> {
  if (session.provider !== 'google') return false
  const users = await listAllowedUsers()
  return users.some((user) => user.id === id && user.email === session.name)
}

// Every action is a public endpoint like any Server Action, so each checks for the admin
// itself, first (against the list as it is now), then the kill switch, then its input.
export async function addUserAction(
  _previous: UsersState,
  formData: FormData,
): Promise<UsersState> {
  const session = await requireAdmin()
  if (isReadOnly()) return { error: READ_ONLY_MESSAGE }

  const value = formData.get('email')
  const email = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (email.length > 254 || !EMAIL.test(email)) return { error: 'Enter an email address.' }
  const role = formData.get('role')
  if (!isRole(role)) return { error: 'Choose what they may do.' }

  let stored
  try {
    stored = await allowUser(email, session.name, role)
  } catch (error) {
    console.error('Could not add a user', error)
    return { error: 'Could not add that user.' }
  }
  // The API leaves someone who already has access as they were.
  if (stored.role !== role) {
    return { error: 'They already have access. Change their permissions in the list below.' }
  }
  audit('access.allowed', { user: session.name, email, role })
  refresh() // the list is not cached; this re-renders the page with the new entry
  return null
}

// `id` is bound by the form and `role` is passed by it; both still arrive from the browser.
export async function setRoleAction(
  id: string,
  _previous: UsersState,
  role: unknown,
): Promise<UsersState> {
  const session = await requireAdmin()
  if (isReadOnly()) return { error: READ_ONLY_MESSAGE }
  if (!UUID.test(id) || !isRole(role)) return { error: 'That is not a valid change.' }

  try {
    if (await isOwnEntry(session, id)) return { error: OWN_ENTRY }
    if (!(await setUserRole(id, role))) return { error: 'They no longer have access.' }
  } catch (error) {
    console.error('Could not change a role', error)
    return { error: 'Could not save that change.' }
  }
  audit('access.role_changed', { user: session.name, id, role })
  refresh()
  return null
}

export async function revokeUserAction(id: string, _previous: UsersState): Promise<UsersState> {
  const session = await requireAdmin()
  if (isReadOnly()) return { error: READ_ONLY_MESSAGE }
  if (!UUID.test(id)) return { error: 'That is not a valid entry.' }

  try {
    if (await isOwnEntry(session, id)) return { error: OWN_ENTRY }
    await revokeUser(id)
  } catch (error) {
    console.error('Could not revoke', error)
    return { error: 'Could not revoke that entry.' }
  }
  audit('access.revoked', { user: session.name, id })
  refresh()
  return null
}
