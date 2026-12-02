'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { loginAction } from '@/app/login/actions.ts'
import FormField from './FormField.tsx'

// The sign-in form. A Client Component only for useActionState, which supplies the pending
// state and the error message the action returns. `next` rides along as a hidden field and
// is checked again on the server before it is followed.
export default function LoginForm({ next }: { next: string }) {
  const [state, formAction, isPending] = useActionState(loginAction, null)

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <FormField label="Name" name="name" autoComplete="username" autoCapitalize="none" required />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      {state?.error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  )
}
