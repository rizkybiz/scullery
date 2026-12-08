'use client'

import { CircleCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useState } from 'react'
import { createRecipeAction } from '@/app/(app)/recipes/actions.ts'
import { fromRecipe, type RecipeFormState } from '@/lib/forms/fromRecipe.ts'
import { IMPORT_DISABLED_MESSAGE } from '@/lib/utils.ts'
import type { Unit } from '@/lib/api/units.ts'
import type { ImportOutcome } from '@/lib/workflows/importRecipe.ts'
import ImportPanel from './ImportPanel.tsx'
import RecipeForm from './RecipeForm.tsx'

type Done = Extract<ImportOutcome, { ok: true }>

// The "new recipe" page's client part: the import panel above the recipe form. An imported
// draft re-mounts the form (a new `key`) filled in with it, so the person reviews and saves it
// with the same form, the same checks and the same Server Action as a recipe typed by hand.
//
// With importing switched off (READ_ONLY or IMPORT_DISABLED), the panel says so instead of
// offering the form. That is for people; the Server Action refuses on its own either way.
export default function NewRecipeEditor(props: EditorProps) {
  // Next keeps a page you leave, hidden, with everything typed into it, and shows it again on
  // the next visit. For this page that brought back an old link and a half-filled form. The
  // router's bfcacheId changes on every fresh visit (a link, a button, Sue opening the import
  // form) and stays the same for the browser's Back and Forward, so a visit starts clean
  // while Back still gives you your work.
  const { bfcacheId } = useRouter()
  return <Editor key={bfcacheId} {...props} />
}

type EditorProps = {
  units: Unit[]
  importEnabled: boolean
  importLink: string // a link to start the import form with, or ''
}

function Editor({ units, importEnabled, importLink }: EditorProps) {
  const [draft, setDraft] = useState<{ key: number; state: RecipeFormState; from: Done } | null>(
    null,
  )
  const onDraft = useCallback(
    (done: Done) =>
      setDraft((previous) => ({
        key: (previous?.key ?? 0) + 1,
        state: fromRecipe(done.recipe),
        from: done,
      })),
    [],
  )

  return (
    <div className="space-y-6">
      {importEnabled ? (
        <ImportPanel onDraft={onDraft} initialLink={importLink} />
      ) : (
        <p role="status" className="rounded-lg border bg-muted px-4 py-3 text-muted-foreground">
          {IMPORT_DISABLED_MESSAGE}
        </p>
      )}
      {draft && (
        <div
          role="status"
          className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 px-4 py-3 text-sm"
        >
          <p className="flex gap-2">
            <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              Filled in from{' '}
              {draft.from.via.source === 'jsonld' ? "the page's recipe data" : 'the text'} by{' '}
              {draft.from.via.model} through AI Gateway, in {(draft.from.via.ms / 1000).toFixed(1)}{' '}
              s. Check every field before saving.
            </span>
          </p>
          {draft.from.warnings.length > 0 && (
            <ul className="list-disc space-y-1 pl-10 text-muted-foreground">
              {draft.from.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <RecipeForm
        key={draft?.key ?? 0}
        units={units}
        action={createRecipeAction}
        initial={draft?.state}
      />
    </div>
  )
}
