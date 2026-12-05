import type { ReactNode } from 'react'
import { getSession } from '@/lib/auth/dal.ts'
import { allows } from '@/lib/auth/roles.ts'

// Shows its children only to someone who may write: the New tab, the New recipe button, a
// recipe's Edit and Delete. Hiding is a courtesy. The pages and Server Actions behind these
// check for themselves. A Server Component that reads the session, so it needs <Suspense>
// where the surrounding page is static.
export default async function WritersOnly({ children }: { children: ReactNode }) {
  const session = await getSession()
  if (!session || !allows(session.role, 'write')) return null
  return children
}
