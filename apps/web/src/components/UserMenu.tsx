import AccountMenu from '@/components/AccountMenu.tsx'
import { getSession } from '@/lib/auth/dal.ts'
import { allows, ROLE_LABELS } from '@/lib/auth/roles.ts'

// Who is signed in. A Server Component: it reads the session and hands AccountMenu only what
// the menu shows. Renders nothing when nobody is signed in. Hiding "Users" is a courtesy; the
// page and its actions check for an admin themselves.
export default async function UserMenu() {
  const session = await getSession()
  if (!session) return null

  const account = session.provider === 'google' ? 'Google account' : 'local account'
  return (
    <AccountMenu
      name={session.name}
      detail={`${ROLE_LABELS[session.role]} · ${account}`}
      canManageUsers={allows(session.role, 'admin')}
    />
  )
}
