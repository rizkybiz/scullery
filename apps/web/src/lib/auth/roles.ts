// What someone may do. The roles stack: write includes read, and admin includes write.
// Plain logic with no Next.js imports, so the browser, the server and the session use the same.
export const ROLES = ['read', 'write', 'admin'] as const
export type Role = (typeof ROLES)[number]

export const ROLE_LABELS: Record<Role, string> = { read: 'Read', write: 'Write', admin: 'Admin' }

export function isRole(value: unknown): value is Role {
  return ROLES.includes(value as Role)
}

// allows says whether someone with `role` may do what needs `needed`.
export function allows(role: Role, needed: Role): boolean {
  return ROLES.indexOf(role) >= ROLES.indexOf(needed)
}

// The two password accounts are not on the API's list, so their roles are fixed here: the admin
// is the way in when nothing else works, and the reviewer may read and write.
export function localRole(name: string): Role {
  return name === 'admin' ? 'admin' : 'write'
}

export const NOT_ALLOWED_MESSAGE = 'Your account can’t make that change.'
