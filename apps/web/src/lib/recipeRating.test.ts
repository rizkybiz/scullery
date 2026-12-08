import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ratingFromHtml } from './recipeRating.ts'

const page = (json: unknown) =>
  `<html><script type="application/ld+json">${JSON.stringify(json)}</script></html>`
const recipe = (aggregateRating: unknown) => ({ '@type': 'Recipe', name: 'X', aggregateRating })

test('reads a rating and its count', () => {
  const html = page(
    recipe({ '@type': 'AggregateRating', ratingValue: '4.84', ratingCount: '1,203' }),
  )
  assert.deepEqual(ratingFromHtml(html), { value: 4.8, count: 1203 })
})

test('finds the recipe inside a @graph, and takes reviewCount when there is no ratingCount', () => {
  const html = page({
    '@graph': [{ '@type': 'WebPage' }, recipe({ ratingValue: 4.5, reviewCount: 88 })],
  })
  assert.deepEqual(ratingFromHtml(html), { value: 4.5, count: 88 })
})

test('a rating without a count is still a rating', () => {
  assert.deepEqual(ratingFromHtml(page(recipe({ ratingValue: 4 }))), { value: 4, count: null })
})

test('nothing, a bad value or another scale gives no rating', () => {
  assert.equal(ratingFromHtml('<html>no data</html>'), null)
  assert.equal(ratingFromHtml(page(recipe(undefined))), null)
  assert.equal(ratingFromHtml(page(recipe({ ratingValue: 9 }))), null)
  assert.equal(ratingFromHtml(page(recipe({ ratingValue: 8, bestRating: 10 }))), null)
  assert.equal(ratingFromHtml(page(recipe({ ratingValue: 'great' }))), null)
  assert.equal(ratingFromHtml('<script type="application/ld+json">{broken</script>'), null)
})
