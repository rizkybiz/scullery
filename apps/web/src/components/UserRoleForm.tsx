'use client'

import { startTransition, useActionState, useState } from 'react'
import { setRoleAction } from '@/app/(app)/admin/users/actions.ts'
import { Button } from '@/components/ui/button'
import type { Role } from '@/lib/auth/roles.ts'
import RoleCheckboxes from './RoleCheckboxes.tsx'

// One person's permissions on the Users page. Save appears once the boxes differ from what is
// stored. The action is called from the button, not through a <form>: React resets a form after
// its action, which would untick the boxes again when a save fails.
export default function UserRoleForm({
  id,
  email,
  role,
}: {
  id: string
  email: string
  role: Role
}) {
  const [chosen, setChosen] = useState(role)
  const [state, save, isPending] = useActionState(setRoleAction.bind(null, id), null)

  return (
    <div className="flex flex-wrap items-center gap-x-4">
      <RoleCheckboxes value={chosen} onChange={setChosen} label={`Permissions for ${email}`} />
      {chosen !== role && (
        <Button
          type="button"
          size="sm"
          aria-label={`Save permissions for ${email}`}
          disabled={isPending}
          onClick={() => startTransition(() => save(chosen))}
        >
          {isPending ? 'Saving…' : 'Save'}
        </Button>
      )}
      {state?.error && (
        <span role="alert" className="text-sm text-destructive">
          {state.error}
        </span>
      )}
    </div>
  )
}
