import AccountMenu from '@/components/AccountMenu.tsx'
import { getSession, isAdmin } from '@/lib/auth/dal.ts'

// Who is signed in. A Server Component: it reads the session and hands AccountMenu only what
// the menu shows. Renders nothing when nobody is signed in. Hiding "Access" is a courtesy; the
// page and its actions check for the admin themselves.
export default async function UserMenu() {
  const session = await getSession()
  if (!session) return null

  const admin = isAdmin(session)
  const detail =
    session.provider === 'google'
      ? 'Signed in with Google'
      : admin
        ? 'Admin · local account'
        : 'Local account'

  return <AccountMenu name={session.name} detail={detail} canManageAccess={admin} />
}
