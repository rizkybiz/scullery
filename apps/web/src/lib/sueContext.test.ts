import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contextFor, pageState, readPageState } from './sueContext.ts'

const ID = '4f1c2b7e-6a0d-4d5e-9b8a-1c2d3e4f5a6b'

test('the address says which page it is', () => {
  assert.deepEqual(pageState(`/recipes/${ID}`), { page: 'recipe', recipeId: ID })
  assert.deepEqual(pageState(`/recipes/${ID.toUpperCase()}/edit`), { page: 'recipe', recipeId: ID })
  assert.deepEqual(pageState('/recipes/new'), { page: 'new' })
  assert.deepEqual(pageState('/recipes'), { page: 'other' })
  assert.deepEqual(pageState('/recipes/not-an-id'), { page: 'other' })
})

test('what a request claims is checked', () => {
  assert.deepEqual(readPageState({ page: 'recipe', recipeId: ID }), {
    page: 'recipe',
    recipeId: ID,
  })
  assert.deepEqual(readPageState({ page: 'recipe', recipeId: '../../etc' }), { page: 'other' })
  assert.deepEqual(readPageState({ page: 'recipe', recipeId: 7 }), { page: 'other' })
  assert.deepEqual(readPageState('hello'), { page: 'other' })
  assert.deepEqual(readPageState(null), { page: 'other' })
})

test('the recipe is included when it could be read, and the id always', () => {
  const state = { page: 'recipe', recipeId: ID } as const
  const withRecipe = contextFor(state, '{"title":"Chili"}')
  assert.equal(withRecipe.length, 2)
  assert.equal(withRecipe[1], '{"title":"Chili"}')
  assert.match(withRecipe[0]!, /4f1c2b7e/)
  const without = contextFor(state, null)
  assert.equal(without.length, 1)
  assert.match(without[0]!, /4f1c2b7e/)
  assert.deepEqual(contextFor({ page: 'other' }, null), [])
})
