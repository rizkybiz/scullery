import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatQuantity } from './utils.ts'

test('common kitchen fractions are written as fractions, also after scaling', () => {
  assert.equal(formatQuantity(0.5), '½')
  assert.equal(formatQuantity(1.5), '1½')
  assert.equal(formatQuantity(1 / 3), '⅓')
  assert.equal(formatQuantity(1 / 6), '⅙') // a third of a teaspoon, halved
  assert.equal(formatQuantity(5 / 6), '⅚')
  assert.equal(formatQuantity(3 / 8), '⅜')
  assert.equal(formatQuantity(2 + 7 / 8), '2⅞')
})

test('anything else is a decimal of at most two places', () => {
  assert.equal(formatQuantity(3), '3')
  assert.equal(formatQuantity(0.3), '0.3')
  assert.equal(formatQuantity(1.2345), '1.23')
})
