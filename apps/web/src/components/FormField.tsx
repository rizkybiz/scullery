import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

type FormFieldProps = {
  label: string
  // Controlled: pass `value` and `onChange`. Uncontrolled (a plain <form> field): pass `name`
  // instead and read it from the submitted FormData.
  value?: string
  onChange?: (value: string) => void
  name?: string
  type?: 'text' | 'number' | 'password' | 'email'
  autoComplete?: string
  autoCapitalize?: 'none'
  required?: boolean
  multiline?: boolean
  error?: string
  className?: string
}

// One labelled field: a label above an input (or a textarea), and the field's error below it,
// linked by aria-describedby so a screen reader reads it with the field. Used by the recipe
// form (controlled) and the sign-in and add-user forms (uncontrolled).
export default function FormField({
  label,
  value,
  error,
  onChange,
  name,
  type = 'text',
  autoComplete,
  autoCapitalize,
  required,
  multiline = false,
  className,
}: FormFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const shared = {
    id,
    name,
    value,
    required,
    'aria-describedby': error ? errorId : undefined,
    'aria-invalid': error ? true : undefined,
  }
  return (
    <div className={cn('grid gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea {...shared} onChange={(event) => onChange?.(event.target.value)} />
      ) : (
        <Input
          {...shared}
          type={type}
          inputMode={type === 'number' ? 'decimal' : undefined}
          autoComplete={autoComplete}
          autoCapitalize={autoCapitalize}
          onChange={(event) => onChange?.(event.target.value)}
        />
      )}
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
