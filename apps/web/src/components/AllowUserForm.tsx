'use client'

import { useActionState } from 'react'
import { allowUserAction } from '@/app/(app)/admin/access/actions.ts'
import { Button } from '@/components/ui/button'
import FormField from './FormField.tsx'

// The admin's "let this Google account in" form.
export default function AllowUserForm() {
  const [state, formAction, isPending] = useActionState(allowUserAction, null)
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <FormField
        label="Google account email"
        name="email"
        type="email"
        autoComplete="off"
        autoCapitalize="none"
        required
        error={state?.error}
        className="min-w-0 flex-[1_1_14rem]"
      />
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Adding…' : 'Allow'}
      </Button>
    </form>
  )
}
