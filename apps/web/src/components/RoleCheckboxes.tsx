'use client'

import { useId, type Dispatch, type SetStateAction } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { allows, ROLE_LABELS, ROLES, type Role } from '@/lib/auth/roles.ts'

// Read, Write and Admin as three boxes over one role. The roles stack, so ticking a box ticks
// and locks the ones below it, and Read is always on: having no access at all is Revoke.
export default function RoleCheckboxes({
  value,
  onChange,
  label,
}: {
  value: Role
  onChange: Dispatch<SetStateAction<Role>>
  label: string
}) {
  const id = useId()

  // Written as updates from the current role, so the order of two changes cannot matter.
  function toggle(box: Role, ticked: boolean) {
    onChange((current) => {
      if (box === 'admin') return ticked ? 'admin' : current === 'admin' ? 'write' : current
      return current === 'admin' ? current : ticked ? 'write' : 'read'
    })
  }

  return (
    <fieldset className="flex flex-wrap gap-x-4">
      <legend className="sr-only">{label}</legend>
      {ROLES.map((box) => (
        <div key={box} className="flex min-h-11 items-center gap-2">
          <Checkbox
            id={`${id}-${box}`}
            checked={allows(value, box)}
            disabled={box === 'read' || (box === 'write' && value === 'admin')}
            onCheckedChange={(ticked) => toggle(box, ticked === true)}
          />
          <Label htmlFor={`${id}-${box}`}>{ROLE_LABELS[box]}</Label>
        </div>
      ))}
    </fieldset>
  )
}
