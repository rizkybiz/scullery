import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pageContext } from './sueContext.ts'

const ID = '4f1c2b7e-6a0d-4d5e-9b8a-1c2d3e4f5a6b'

test('a recipe page names the recipe', () => {
  const [line] = pageContext(`/recipes/${ID}`, new Map([[ID, 'Weeknight Chili']]))
  assert.match(line!, /"Weeknight Chili", id 4f1c2b7e/)
  assert.match(pageContext(`/recipes/${ID}/edit`, new Map())[0]!, /id 4f1c2b7e/)
})

test('other pages say little or nothing', () => {
  assert.deepEqual(pageContext('/recipes', new Map()), [])
  assert.equal(pageContext('/recipes/new', new Map()).length, 1)
  assert.deepEqual(pageContext('/recipes/not-an-id', new Map()), [])
})
