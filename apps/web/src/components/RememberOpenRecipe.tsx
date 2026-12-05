'use client'

import { useEffect } from 'react'
import { openRecipe } from '@/lib/openRecipes.ts'

// Put on a recipe's page: showing the recipe adds it to the open-recipes strip. It draws
// nothing. Next keeps recently visited pages hidden rather than removing them, and runs their
// effects again when shown, so returning to a recipe counts as looking at it too.
export default function RememberOpenRecipe({ id, title }: { id: string; title: string }) {
  useEffect(() => openRecipe(id, title), [id, title])
  return null
}
