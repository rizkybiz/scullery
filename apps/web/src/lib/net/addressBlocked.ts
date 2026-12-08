import { BlockList, isIP } from 'node:net'

// Addresses the recipe import must never fetch from: anything that is not an ordinary public
// web address. Written as a table of ranges and checked by Node's own BlockList, which does the
// address arithmetic (a hand-written text check once missed IPv6 forms such as
// [::ffff:7f00:1], which is 127.0.0.1). BlockList treats an IPv4-mapped IPv6 address as the
// IPv4 address it carries, so the IPv4 rows cover that form (do not add ::ffff:0:0/96: it would
// block every IPv4 address).
const IPV4: [string, number][] = [
  ['0.0.0.0', 8], // "this" network
  ['10.0.0.0', 8], // private
  ['100.64.0.0', 10], // carrier-grade NAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local, including cloud metadata 169.254.169.254
  ['172.16.0.0', 12], // private
  ['192.0.0.0', 24], // IETF protocol assignments (only this /24: the rest of 192.0.0.0/16 is public)
  ['192.0.2.0', 24], // documentation
  ['192.88.99.0', 24], // old 6to4 relay
  ['192.168.0.0', 16], // private
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24], // documentation
  ['203.0.113.0', 24], // documentation
  ['224.0.0.0', 3], // multicast, reserved, broadcast
]

const IPV6: [string, number][] = [
  ['::', 96], // unspecified, loopback, and the old IPv4-compatible form
  ['64:ff9b::', 96], // NAT64, which can reach IPv4 private space
  ['64:ff9b:1::', 48], // local-use NAT64
  ['2001::', 32], // Teredo
  ['2001:db8::', 32], // documentation
  ['2002::', 16], // 6to4, which embeds an IPv4 address
  ['fc00::', 7], // unique local
  ['fe80::', 10], // link-local
  ['ff00::', 8], // multicast
]

const blocked = new BlockList()
for (const [network, prefix] of IPV4) blocked.addSubnet(network, prefix, 'ipv4')
for (const [network, prefix] of IPV6) blocked.addSubnet(network, prefix, 'ipv6')

// True for an address the import must not fetch. Anything that is not an IP address at all is
// refused too.
export function addressBlocked(address: string): boolean {
  const family = isIP(address)
  if (family === 4) return blocked.check(address, 'ipv4')
  if (family === 6) return blocked.check(address, 'ipv6')
  return true
}
