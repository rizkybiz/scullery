'use client'

import { LogOut, SunMoon, Users } from 'lucide-react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { startTransition, useRef } from 'react'
import { ThemePill } from '@/components/ThemeSwitch.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { logoutAction } from '@/app/login/actions.ts'
import { closeAllRecipes } from '@/lib/openRecipes.ts'

// The round initial in the header. It opens a menu: who is signed in on a dark band, then what
// they can do (Users for an admin, the light/dark slider, Sign out) on the lighter menu below.
//
// A Client Component because the open menu and the theme exist only in the browser. The menu's
// content is rendered only once opened, so reading the theme here cannot mismatch the server.
export default function AccountMenu({
  name,
  detail,
  canManageUsers,
}: {
  name: string
  detail: string
  canManageUsers: boolean
}) {
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === 'dark'
  // Closing a menu hands focus back to the initial, which draws the focus ring around it. A
  // keyboard user needs that to know where they are; after a mouse or finger it is just a stray
  // outline. So remember which was used last.
  const byKeyboard = useRef(false)
  const usedKeyboard = () => {
    byKeyboard.current = true
  }
  const usedPointer = () => {
    byKeyboard.current = false
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        onKeyDown={usedKeyboard}
        onPointerDown={usedPointer}
        aria-label={`Account menu for ${name}`}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full"
      >
        <span className="flex size-8 items-center justify-center rounded-full border bg-menu-header text-sm font-semibold text-menu-header-foreground uppercase">
          {name.charAt(0)}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-64 p-0"
        onKeyDown={usedKeyboard}
        onEscapeKeyDown={usedKeyboard}
        onPointerDown={usedPointer}
        onPointerDownOutside={usedPointer}
        onCloseAutoFocus={(event) => {
          if (!byKeyboard.current) event.preventDefault()
        }}
      >
        <DropdownMenuLabel className="bg-menu-header px-3 py-2.5 text-menu-header-foreground">
          <span className="block break-all">{name}</span>
          <span className="block text-xs font-normal opacity-80">{detail}</span>
        </DropdownMenuLabel>
        <div className="p-1">
          {canManageUsers && (
            <DropdownMenuItem asChild>
              <Link href="/admin/users" className="text-foreground no-underline hover:no-underline">
                <Users aria-hidden="true" />
                Users
              </Link>
            </DropdownMenuItem>
          )}
          {/* The same slider as the overview's header, as a menu item so the arrow keys reach it.
              preventDefault keeps the menu open, so the knob is seen to move. */}
          <DropdownMenuItem
            aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}
            className="group"
            onSelect={(event) => {
              event.preventDefault()
              setTheme(dark ? 'light' : 'dark')
            }}
          >
            <SunMoon aria-hidden="true" />
            Theme
            <span className="ml-auto">
              <ThemePill dark={dark} />
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {/* The open recipes are kept in this browser, so they go too: the next person to
              sign in here should not see them. */}
          <DropdownMenuItem
            onSelect={() => {
              closeAllRecipes()
              startTransition(() => logoutAction())
            }}
          >
            <LogOut aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
