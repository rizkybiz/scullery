import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatAmount, scaleLine } from './scaleIngredients.ts'

const garlic = {
  quantity_min: 2,
  quantity_max: 3,
  unit_code: 'clove',
  name: 'garlic',
  preparation: 'minced',
  note: null,
  raw_text: '2-3 clove garlic, minced',
}

test('amounts read like a cook would say them', () => {
  assert.equal(formatAmount(1.5), '1 1/2')
  assert.equal(formatAmount(1 / 3), '1/3')
  assert.equal(formatAmount(2.01), '2')
  assert.equal(formatAmount(12.64), '12.6')
})

test('a range scales at both ends', () => {
  assert.equal(scaleLine(garlic, 2), '4-6 clove garlic, minced')
  assert.equal(scaleLine(garlic, 0.5), '1-1 1/2 clove garlic, minced')
})

test('a line with no amount stays as saved', () => {
  const salt = { ...garlic, quantity_min: null, quantity_max: null, raw_text: 'salt, to taste' }
  assert.equal(scaleLine(salt, 3), 'salt, to taste')
})

test('a note is kept', () => {
  assert.equal(
    scaleLine({ ...garlic, quantity_max: null, preparation: null, note: 'or shallots' }, 1),
    '2 clove garlic (or shallots)',
  )
})
