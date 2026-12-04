'use client'

import { LogOut, Moon, Sun, Users } from 'lucide-react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { startTransition } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { logoutAction } from '@/app/login/actions.ts'

// The round initial in the header. It opens a menu: who is signed in on a dark band, then what
// they can do (Access for the admin, light/dark, Sign out) on the lighter menu below.
//
// A Client Component because the open menu and the theme exist only in the browser. The menu's
// content is rendered only once opened, so reading the theme here cannot mismatch the server.
export default function AccountMenu({
  name,
  detail,
  canManageAccess,
}: {
  name: string
  detail: string
  canManageAccess: boolean
}) {
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === 'dark'
  const ThemeIcon = dark ? Sun : Moon

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account menu for ${name}`}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full"
      >
        <span className="flex size-8 items-center justify-center rounded-full border bg-menu-header text-sm font-semibold text-menu-header-foreground uppercase">
          {name.charAt(0)}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-0">
        <DropdownMenuLabel className="bg-menu-header px-3 py-2.5 text-menu-header-foreground">
          <span className="block break-all">{name}</span>
          <span className="block text-xs font-normal opacity-80">{detail}</span>
        </DropdownMenuLabel>
        <div className="p-1">
          {canManageAccess && (
            <DropdownMenuItem asChild>
              <Link
                href="/admin/access"
                className="text-foreground no-underline hover:no-underline"
              >
                <Users aria-hidden="true" />
                Access
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setTheme(dark ? 'light' : 'dark')}>
            <ThemeIcon aria-hidden="true" />
            {dark ? 'Light mode' : 'Dark mode'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => startTransition(() => logoutAction())}>
            <LogOut aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
