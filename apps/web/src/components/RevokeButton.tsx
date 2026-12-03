'use client'

import { useActionState } from 'react'
import { revokeUserAction } from '@/app/(app)/admin/access/actions.ts'
import { Button } from '@/components/ui/button'

// Takes one person's Google sign-in away. No confirm step: adding the email again undoes it.
export default function RevokeButton({ id, email }: { id: string; email: string }) {
  const [state, formAction, isPending] = useActionState(revokeUserAction.bind(null, id), null)
  return (
    <form action={formAction} className="flex items-center gap-2">
      {state?.error && (
        <span role="alert" className="text-sm text-destructive">
          {state.error}
        </span>
      )}
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        aria-label={`Revoke ${email}`}
        disabled={isPending}
        className="text-muted-foreground hover:text-destructive"
      >
        {isPending ? 'Revoking…' : 'Revoke'}
      </Button>
    </form>
  )
}
