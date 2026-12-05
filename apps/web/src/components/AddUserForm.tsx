'use client'

import { useActionState, useState } from 'react'
import { addUserAction } from '@/app/(app)/admin/users/actions.ts'
import { Button } from '@/components/ui/button'
import type { Role } from '@/lib/auth/roles.ts'
import FormField from './FormField.tsx'
import RoleCheckboxes from './RoleCheckboxes.tsx'

// The admin's "add a user" form: a Google account's email and what they may do.
export default function AddUserForm() {
  const [state, formAction, isPending] = useActionState(addUserAction, null)
  const [role, setRole] = useState<Role>('write')
  return (
    <form action={formAction} className="space-y-2">
      <FormField
        label="Google account email"
        name="email"
        type="email"
        autoComplete="off"
        autoCapitalize="none"
        required
        error={state?.error}
      />
      <input type="hidden" name="role" value={role} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <RoleCheckboxes value={role} onChange={setRole} label="Permissions" />
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Adding…' : 'Add user'}
        </Button>
      </div>
    </form>
  )
}
