import { Suspense } from 'react'
import AllowUserForm from '@/components/AllowUserForm.tsx'
import RevokeButton from '@/components/RevokeButton.tsx'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { listAllowedUsers, type AllowedUser } from '@/lib/api/allowedUsers.ts'
import { requireAdmin } from '@/lib/auth/dal.ts'

// The admin's access page: who may sign in with Google. The heading is static; the rest
// depends on who is asking, so it streams in behind <Suspense>.
export default function AccessPage() {
  return (
    <>
      <div className="mb-6 space-y-1">
        <h1>Access</h1>
        <p className="text-sm text-muted-foreground">
          Who may sign in with Google. Revoking stops new sign-ins; someone already signed in stays
          in for up to eight hours.
        </p>
      </div>
      <Suspense fallback={<p>Loading…</p>}>
        <AccessList />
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

async function AccessList() {
  await requireAdmin() // before any data, and outside any try/catch
  const users = await readUsers()

  return (
    <div className="space-y-6">
      <AllowUserForm />
      {users === null ? (
        <p role="alert" className="text-destructive">
          Could not load the list.
        </p>
      ) : users.length === 0 ? (
        <p className="text-muted-foreground">Nobody yet. Add an email above.</p>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <ul aria-label="Allowed accounts" className="divide-y">
            {users.map((user) => (
              <AccessRow key={user.id} user={user} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

const DATE = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
const day = (iso: string) => DATE.format(new Date(iso))

function AccessRow({ user }: { user: AllowedUser }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-medium break-all">
          {user.email}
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
      {!user.revoked_at && <RevokeButton id={user.id} email={user.email} />}
    </li>
  )
}
