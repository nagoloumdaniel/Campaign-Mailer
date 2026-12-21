/**
 * What is not worth a message in the alert chat.
 *
 * Each rule drops a failure that heals by itself or that the application did
 * not cause. The error is still logged and still goes to Sentry: only the
 * Telegram message is skipped. A real outage stays loud through the queue and
 * worker alerts in alerts.ts.
 */

const TRANSIENT_CODES = new Set(['ECONNRESET', 'EPIPE', '57P01', '57P02', '57P03'])

const TRANSIENT_MESSAGE =
  /connection terminated|terminating connection|connection is closed|socket closed unexpectedly|connection timeout|read ECONNRESET|Client network socket disconnected/i

/**
 * A dropped connection to PostgreSQL or Redis: a pooler recycling, Neon waking
 * up, an Upstash blip. The client reconnects on its own, so a person has
 * nothing to do.
 */
export function isTransientConnection(error: unknown): boolean {
  const e = error as { code?: unknown; message?: unknown; errors?: unknown } | null
  if (e === null || typeof e !== 'object') return false

  if (typeof e.code === 'string' && TRANSIENT_CODES.has(e.code)) return true
  if (typeof e.message === 'string' && TRANSIENT_MESSAGE.test(e.message)) return true

  return (
    Array.isArray(e.errors) &&
    e.errors.length > 0 &&
    e.errors.every(isTransientConnection)
  )
}

const BROWSER_NOISE =
  /ResizeObserver loop|^Script error\.?$|Failed to fetch|Load failed|NetworkError|Network request failed|Importing a module script failed|dynamically imported module|Loading chunk|Non-Error promise rejection|The operation was aborted|AbortError/im

const EXTENSION_URI = /(?:chrome|moz|safari-web|safari)-extension:\/\//i

/**
 * A browser error the application cannot act on: a lost connection, a tab
 * left open across a deploy (the old chunk is gone), a cross-origin script
 * that hides its error, or code injected by an extension.
 */
export function isBrowserNoise(error: {
  title: string
  message?: string | undefined
  stack?: string | undefined
}): boolean {
  const text = `${error.title}\n${error.message ?? ''}`
  return BROWSER_NOISE.test(text) || EXTENSION_URI.test(error.stack ?? '')
}

/** A CSP report caused by an extension, not by the application's own pages. */
export function isExtensionViolation(blocked: string | undefined): boolean {
  return blocked !== undefined && EXTENSION_URI.test(blocked)
}
