'use server'

import { refresh } from 'next/cache'
import { allowUser, revokeUser } from '@/lib/api/allowedUsers.ts'
import { audit } from '@/lib/audit.ts'
import { requireAdmin } from '@/lib/auth/dal.ts'
import { isReadOnly, READ_ONLY_MESSAGE } from '@/lib/utils.ts'

// What the access forms get back: an error, or null when the change was made (and initially).
export type AccessState = { error: string } | null

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Both actions are public endpoints like any Server Action, so each checks for the admin
// itself, first, then the kill switch, then its input.
export async function allowUserAction(
  _previous: AccessState,
  formData: FormData,
): Promise<AccessState> {
  const session = await requireAdmin()
  if (isReadOnly()) return { error: READ_ONLY_MESSAGE }

  const value = formData.get('email')
  const email = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (email.length > 254 || !EMAIL.test(email)) return { error: 'Enter an email address.' }

  try {
    await allowUser(email, session.name)
  } catch (error) {
    console.error('Could not add to the allowed list', error)
    return { error: 'Could not add that email.' }
  }
  audit('access.allowed', { user: session.name, email })
  refresh() // the list is not cached; this re-renders the page with the new entry
  return null
}

// `id` is bound by the form; it still arrives from the browser, so it is checked.
export async function revokeUserAction(id: string, _previous: AccessState): Promise<AccessState> {
  const session = await requireAdmin()
  if (isReadOnly()) return { error: READ_ONLY_MESSAGE }
  if (!UUID.test(id)) return { error: 'That is not a valid entry.' }

  try {
    await revokeUser(id)
  } catch (error) {
    console.error('Could not revoke', error)
    return { error: 'Could not revoke that entry.' }
  }
  audit('access.revoked', { user: session.name, id })
  refresh()
  return null
}
