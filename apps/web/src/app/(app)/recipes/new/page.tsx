import BackLink from '@/components/BackLink.tsx'
import { connection } from 'next/server'
import { Suspense } from 'react'
import NewRecipeEditor from '@/components/NewRecipeEditor.tsx'
import { listUnits, type Unit } from '@/lib/api/units.ts'
import { requireWriter } from '@/lib/auth/dal.ts'
import { isImportDisabled, webAddress } from '@/lib/utils.ts'

// The page itself is a static shell: a link, a heading and a fallback. The form (with the
// import panel above it) needs the list of units from the API, so it streams in behind <Suspense>.
export default function NewRecipePage({ searchParams }: PageProps<'/recipes/new'>) {
  return (
    <>
      <BackLink href="/recipes">All recipes</BackLink>
      <h1 className="mb-6">New recipe</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <NewRecipeForm searchParams={searchParams} />
      </Suspense>
    </>
  )
}

// Units are optional on an ingredient, so if they cannot be loaded the form still
// works, with only "No unit" to choose. The real error goes to the server log.
async function readUnits(): Promise<Unit[]> {
  try {
    return await listUnits()
  } catch (error) {
    console.error('Could not load units', error)
    return []
  }
}

async function NewRecipeForm({ searchParams }: Pick<PageProps<'/recipes/new'>, 'searchParams'>) {
  // connection() marks this as request-time work. Without it, Next would call the API
  // while building the site (the units are cached and need no request data), which
  // would make `next build` depend on the API being reachable.
  await connection()
  await requireWriter() // before any data: the proxy is a first gate, not the boundary
  const units = await readUnits()
  // A link to import, put in the form by Sue or by anyone's address. It only fills the field:
  // nothing is imported until the person presses Import.
  const { import: link } = await searchParams
  const importLink = typeof link === 'string' ? (webAddress(link) ?? '') : ''
  return (
    <NewRecipeEditor units={units} importEnabled={!isImportDisabled()} importLink={importLink} />
  )
}
