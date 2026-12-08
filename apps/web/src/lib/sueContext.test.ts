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

test('the step they are cooking is checked and passed on', () => {
  assert.deepEqual(pageState(`/recipes/${ID}`, 3), { page: 'recipe', recipeId: ID, step: 3 })
  assert.deepEqual(readPageState({ page: 'recipe', recipeId: ID, step: 3 }), {
    page: 'recipe',
    recipeId: ID,
    step: 3,
  })
  for (const step of [0, -1, 2.5, 'two', 9999]) {
    assert.deepEqual(readPageState({ page: 'recipe', recipeId: ID, step }), {
      page: 'recipe',
      recipeId: ID,
    })
  }
  const lines = contextFor({ page: 'recipe', recipeId: ID, step: 3 }, null)
  assert.match(lines[0]!, /step 3/)
  assert.doesNotMatch(contextFor({ page: 'recipe', recipeId: ID }, null)[0]!, /marked step/)
})
