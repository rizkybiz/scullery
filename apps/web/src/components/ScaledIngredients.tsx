'use client'

import { Minus, Plus } from 'lucide-react'
import { Fragment, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { Recipe } from '@/lib/api/recipes.ts'
import { groupBySection, ingredientLine } from '@/lib/utils.ts'

const MAX_SERVINGS = 200

// A section heading inside the ingredients ("To finish", "For the dough").
const SECTION =
  'px-4 pt-3 pb-1 font-sans text-xs font-semibold tracking-wider text-muted-foreground uppercase'

// The ingredients, with a stepper to cook for a different number of servings. It is plain
// arithmetic in the browser: each amount is multiplied by new servings / saved servings and
// written by the same ingredientLine as before. Nothing is saved, and a reload starts again
// from the saved amounts. A recipe with no saved servings has nothing to scale from, so it
// shows without the stepper.
export default function ScaledIngredients({
  ingredients,
  servings,
}: {
  ingredients: Recipe['ingredients']
  servings: number | null
}) {
  const [wanted, setWanted] = useState(servings)
  const factor = servings && wanted ? wanted / servings : 1

  return (
    <section aria-labelledby="ingredients" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="ingredients">Ingredients</h2>
        {servings !== null && wanted !== null && (
          <div className="flex items-center gap-1" role="group" aria-label="Servings">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Fewer servings"
              disabled={wanted <= 1}
              onClick={() => setWanted(wanted - 1)}
            >
              <Minus aria-hidden="true" />
            </Button>
            <span className="min-w-24 text-center tabular-nums" aria-live="polite">
              Serves {wanted}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="More servings"
              disabled={wanted >= MAX_SERVINGS}
              onClick={() => setWanted(wanted + 1)}
            >
              <Plus aria-hidden="true" />
            </Button>
            {wanted !== servings && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setWanted(servings)}>
                Reset
              </Button>
            )}
          </div>
        )}
      </div>
      <Card className="gap-0 py-2">
        {/* Consecutive lines under the same heading form one list. `key` tells React which
            row is which across renders: use the id, never the index. */}
        {groupBySection(ingredients).map((group) => (
          <Fragment key={group.items[0]!.id}>
            {group.section && <h3 className={SECTION}>{group.section}</h3>}
            <ul className="divide-y">
              {group.items.map((ingredient) => {
                const line = ingredientLine({
                  ...ingredient,
                  quantity_min:
                    ingredient.quantity_min === null ? null : ingredient.quantity_min * factor,
                  quantity_max:
                    ingredient.quantity_max === null ? null : ingredient.quantity_max * factor,
                })
                return (
                  <li key={ingredient.id} className="flex gap-3 px-4 py-2.5">
                    {/* The amount in its own column, so the names line up. */}
                    <span className="w-24 shrink-0 font-medium tabular-nums">{line.amount}</span>
                    <span>
                      {line.text}
                      {line.extras.length > 0 && (
                        <span className="text-muted-foreground"> ({line.extras.join(', ')})</span>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          </Fragment>
        ))}
      </Card>
    </section>
  )
}
