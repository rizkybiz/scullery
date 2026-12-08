import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { addressBlocked } from './addressBlocked.ts'

// Fetching a web page a person chose, for the recipe import and for Sue's online search (to read
// ratings). Both go through the same guard against server-side request forgery.

// Step 1 helper: fetching the page.
//
// Fetching the page a person pasted a link to. Server-side fetching of a user-chosen URL is a
// server-side request forgery (SSRF) risk: a link to http://169.254.169.254/ or http://10.0.0.5/
// would make this server ask its own network for something. This app's functions run on Vercel,
// not inside the Google Cloud network (the API is reached by a signed request, not by network
// position), so the exposure is small, but the guard is cheap and belongs with the fetch:
//
// - only http and https, on their default ports;
// - every address the host name resolves to must be public (no loopback, private, link-local,
//   cloud metadata, carrier-grade NAT, multicast or reserved ranges, IPv4 or IPv6);
// - redirects are followed by hand, at most 3, and each new URL is checked the same way;
// - 10 seconds, 2 MB, and only HTML or plain text.
//
// A remaining gap, documented in the README: the address is checked, then fetch resolves the
// name again (DNS rebinding could change the answer in between). Closing it needs a fetch that
// connects to the checked address; acceptable here given where these functions run.

const MAX_BYTES = 2 * 1024 * 1024
const TIMEOUT_MS = 10_000
const MAX_REDIRECTS = 3

// The fetch says what it is, in the form well-behaved crawlers use ("compatible; name"). It does
// not pretend to be a browser: a site that blocks automated visits has said so, and the answer is
// the paste box, not a disguise.
const USER_AGENT = 'Mozilla/5.0 (compatible; SculleryRecipeImport/1.0)'

const PASTE_INSTEAD = 'Open the page, copy the recipe, and paste it as text instead.'
const BLOCKED_MESSAGE = 'That site blocks automatic visits. ' + PASTE_INSTEAD

export class PageFetchError extends Error {
  // The message is shown to the person, so it says what went wrong in their terms. `retryable`
  // is true for what may pass on its own (a timeout, a 503), false for what will not (a 404).
  readonly retryable: boolean
  // True when the site refuses automatic visits, so only a person in a browser can read it.
  readonly refused: boolean
  constructor(message: string, retryable = false, refused = false) {
    super(message)
    this.name = 'PageFetchError'
    this.retryable = retryable
    this.refused = refused
  }
}

// fetchPage returns the page's HTML (or text) and the URL it finally came from.
export async function fetchPage(
  text: string,
  options: { timeoutMs?: number } = {},
): Promise<{ html: string; url: string }> {
  let url = await checkUrl(text)
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let response: Response
    try {
      response = await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS),
        headers: {
          accept: 'text/html,text/plain;q=0.9',
          'accept-language': 'en',
          'user-agent': USER_AGENT,
        },
      })
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError'
      throw new PageFetchError(
        timedOut ? 'The site took too long to answer.' : 'Could not reach the site.',
        true,
      )
    }
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location')
      await response.body?.cancel()
      if (!location) throw new PageFetchError('The site redirected without saying where to.')
      url = await checkUrl(new URL(location, url).href)
      continue
    }
    if (!response.ok) {
      await response.body?.cancel()
      throw failure(response)
    }
    const type = response.headers.get('content-type') ?? ''
    if (!/^(text\/html|application\/xhtml\+xml|text\/plain)\b/i.test(type)) {
      await response.body?.cancel()
      throw new PageFetchError('That link is not a web page (it may be a PDF or an image).')
    }
    return { html: await readCapped(response), url: url.href }
  }
  throw new PageFetchError('The site redirected too many times.')
}

// checkUrl returns the URL if it may be fetched, or throws a PageFetchError saying why not.
async function checkUrl(text: string): Promise<URL> {
  let url: URL
  try {
    url = new URL(text)
  } catch {
    throw new PageFetchError('That is not a web address.')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new PageFetchError('Only http and https links can be imported.')
  }
  if (url.port !== '' || url.username !== '' || url.password !== '') {
    throw new PageFetchError('Links with a port or a user name cannot be imported.')
  }
  const host = url.hostname.replace(/^\[|\]$/g, '')
  let addresses: string[]
  if (isIP(host)) {
    addresses = [host]
  } else {
    try {
      addresses = (await lookup(host, { all: true, verbatim: true })).map((entry) => entry.address)
    } catch {
      throw new PageFetchError(`Could not find the site ${url.hostname}.`)
    }
  }
  if (addresses.length === 0 || addresses.some(addressBlocked)) {
    throw new PageFetchError('That address is not a public web site.')
  }
  return url
}

// failure turns a refusal into a message that says what to do next. Many recipe sites put bot
// protection in front of their pages (Cloudflare, Akamai and others), which refuses this fetch
// with a 403, a 429, or a challenge page marked by a cf-mitigated header (sometimes on a 503).
// None of those changes on a retry, so they are not retryable: the person hears at once, and is
// told to paste the text instead. Only an ordinary 5xx is worth retrying.
function failure(response: Response): PageFetchError {
  const status = response.status
  if (response.headers.has('cf-mitigated') || status === 403 || status === 429) {
    return new PageFetchError(BLOCKED_MESSAGE, false, true)
  }
  if (status === 401) {
    return new PageFetchError('That page needs a sign-in. ' + PASTE_INSTEAD)
  }
  if (status === 404 || status === 410) {
    return new PageFetchError('The site has no page at that link.')
  }
  return new PageFetchError(`The site answered ${status}.`, status >= 500)
}

async function readCapped(response: Response): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) return ''
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > MAX_BYTES) {
      await reader.cancel()
      throw new PageFetchError('The page is too large to import (over 2 MB).')
    }
    chunks.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}
