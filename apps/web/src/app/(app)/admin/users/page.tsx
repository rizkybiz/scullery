import { Suspense } from 'react'
import AddUserForm from '@/components/AddUserForm.tsx'
import RevokeButton from '@/components/RevokeButton.tsx'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import UserRoleForm from '@/components/UserRoleForm.tsx'
import { listAllowedUsers, type AllowedUser } from '@/lib/api/allowedUsers.ts'
import { requireAdmin } from '@/lib/auth/dal.ts'
import { ROLE_LABELS } from '@/lib/auth/roles.ts'

// The admin's Users page: who may sign in with Google, and what each may do. The heading is
// static; the rest depends on who is asking, so it streams in behind <Suspense>.
export default function UsersPage() {
  return (
    <>
      <div className="mb-6 space-y-1">
        <h1>Users</h1>
        <p className="text-sm text-muted-foreground">
          Who may sign in with Google, and what they may do. A change or a revoke applies to saving
          right away; what someone sees catches up when they next sign in, within eight hours.
        </p>
      </div>
      <Suspense fallback={<p>Loading…</p>}>
        <UserList />
      </Suspense>
    </>
  )
}

async function readUsers(): Promise<AllowedUser[] | null> {
  try {
    return await listAllowedUsers()
  } catch (error) {
    console.error('Could not load the allowed list', error)
    return null
  }
}

async function UserList() {
  const session = await requireAdmin() // before any data, and outside any try/catch
  const users = await readUsers()

  return (
    <div className="space-y-6">
      <AddUserForm />
      {users === null ? (
        <p role="alert" className="text-destructive">
          Could not load the list.
        </p>
      ) : users.length === 0 ? (
        <p className="text-muted-foreground">Nobody yet. Add a user above.</p>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <ul aria-label="Users" className="divide-y">
            {users.map((user) => (
              <UserRow
                key={`${user.id}:${user.role}`}
                user={user}
                isYou={session.provider === 'google' && user.email === session.name}
              />
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

const DATE = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
const day = (iso: string) => DATE.format(new Date(iso))

function UserRow({ user, isYou }: { user: AllowedUser; isYou: boolean }) {
  return (
    <li className="space-y-1 px-4 py-3">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-medium break-all">
          {user.email}
          {isYou && <Badge variant="secondary">You · {ROLE_LABELS[user.role]}</Badge>}
          {user.revoked_at && <Badge variant="secondary">Revoked</Badge>}
        </p>
        <p className="text-sm text-muted-foreground">
          {user.revoked_at
            ? `Revoked ${day(user.revoked_at)}. Add the email again to let them back in.`
            : `Added by ${user.added_by} on ${day(user.added_at)}. ${
                user.google_sub ? 'Has signed in.' : 'Has not signed in yet.'
              }`}
        </p>
      </div>
      {!user.revoked_at && !isYou && (
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <UserRoleForm id={user.id} email={user.email} role={user.role} />
          <div className="ml-auto">
            <RevokeButton id={user.id} email={user.email} />
          </div>
        </div>
      )}
    </li>
  )
}
