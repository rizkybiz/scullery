import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clock, parseTimers, secondsLeft } from './timers.ts'

test('clock reads like a kitchen timer', () => {
  assert.equal(clock(75), '1:15')
  assert.equal(clock(9), '0:09')
  assert.equal(clock(3725), '1:02:05')
})

test('seconds left round up and stop at zero', () => {
  const timer = { id: 'a', label: 'Rice', endsAt: 10_000 }
  assert.equal(secondsLeft(timer, 9_001), 1)
  assert.equal(secondsLeft(timer, 10_000), 0)
  assert.equal(secondsLeft(timer, 12_000), 0)
})

test('only well-formed saved timers are read', () => {
  const raw = JSON.stringify([{ id: 'a', label: 'Rice', endsAt: 1 }, { id: 2 }, 'x'])
  assert.deepEqual(parseTimers(raw), [{ id: 'a', label: 'Rice', endsAt: 1 }])
  assert.deepEqual(parseTimers('not json'), [])
})
