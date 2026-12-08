import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addressBlocked } from './addressBlocked.ts'

// What `new URL(...).hostname` gives for a bracketed address is what the import checks, so the
// IPv6 rows use the forms the URL parser produces.
const BLOCKED = [
  '0.0.0.0',
  '10.1.2.3',
  '100.64.0.1',
  '127.0.0.1',
  '169.254.169.254', // cloud metadata
  '172.16.0.1',
  '172.31.255.255',
  '192.0.0.8',
  '192.0.2.10',
  '192.168.1.1',
  '198.18.0.1',
  '198.51.100.7',
  '203.0.113.9',
  '224.0.0.1',
  '255.255.255.255',
  '::',
  '::1',
  '::7f00:1', // [::127.0.0.1]
  '::ffff:7f00:1', // [::ffff:127.0.0.1]
  '::ffff:a9fe:a9fe', // [::ffff:169.254.169.254]
  '64:ff9b::7f00:1',
  '2001:0:4136:e378:8000:63bf:3fff:fdd2', // Teredo
  '2001:db8::1',
  '2002:7f00:1::', // 6to4 of 127.0.0.1
  'fc00::1',
  'fd12:3456::1',
  'fe80::1',
  'ff02::1',
  'not an address',
]

const ALLOWED = [
  '8.8.8.8',
  '1.1.1.1',
  '172.15.255.255', // just below 172.16.0.0/12
  '172.32.0.1', // just above it
  '100.63.255.255', // just below carrier-grade NAT
  '100.128.0.1', // just above it
  '192.0.1.1', // outside the two reserved /24s
  '192.0.78.1', // a public range under 192.0.0.0/16 (WordPress.com)
  '198.20.0.1', // outside 198.18.0.0/15
  '223.255.255.255', // last address before multicast
  '2606:4700:4700::1111',
  '2a00:1450:4001:81b::200e',
]

test('addresses the import must refuse', () => {
  for (const address of BLOCKED) assert.equal(addressBlocked(address), true, address)
})

test('ordinary public addresses, including the edges of the reserved ranges, are allowed', () => {
  for (const address of ALLOWED) assert.equal(addressBlocked(address), false, address)
})

test('the URL parser turns tricky spellings into addresses that are refused', () => {
  const spellings = [
    'http://[::ffff:127.0.0.1]/',
    'http://[::ffff:169.254.169.254]/',
    'http://[::127.0.0.1]/',
    'http://0x7f.1/',
    'http://2130706433/',
    'http://127.1/',
  ]
  for (const spelling of spellings) {
    const host = new URL(spelling).hostname.replace(/^\[|\]$/g, '')
    assert.equal(addressBlocked(host), true, spelling)
  }
})
