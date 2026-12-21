/**
 * Error alerts to a Telegram bot: the same job as Sentry, in a chat.
 *
 * No dependency (fetch only). Never throws: a failed alert must not break the
 * request or the job that failed. The bot token stays on the server; the
 * browser goes through POST /api/alerts/client.
 *
 * Reads TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID and TELEGRAM_APP_NAME straight
 * from the environment rather than from config/env.ts, which refuses to load
 * without the database and Redis: this module has to work, and be tested, alone.
 */

import { isTransientConnection } from './alertNoise.js'
import { innerErrors, isUnreachable } from './errorDetail.js'

export type Layer = 'frontend' | 'backend' | 'api' | 'service' | 'security'

export interface Alert {
  layer: Layer
  title: string
  message?: string | undefined
  stack?: string | undefined
  /** Route, method, service name... short values, scrubbed before sending. */
  context?: Record<string, string | number | undefined>
  /** Skips the production filter (test script). */
  force?: boolean
}

const TIMEOUT_MS = 4_000
const DUPLICATE_MS = 10 * 60_000
const MAX_PER_MINUTE = 15
// Telegram refuses a message past 4096 characters.
const MAX_LENGTH = 3_800

const LAYER_NAMES: Record<Layer, string> = {
  frontend: 'FRONTEND',
  backend: 'BACKEND',
  api: 'API',
  service: 'SERVICE INTEGRE',
  security: 'SECURITE',
}

export const LAYERS = Object.keys(LAYER_NAMES) as Layer[]

interface TelegramConfig {
  token: string
  chatId: string
  app: string
}

const PLACEHOLDER = 'A_REMPLIR'

/** The config, or null while a variable is missing or still holds A_REMPLIR. */
export function telegramConfig(
  env: Record<string, string | undefined> = process.env,
): TelegramConfig | null {
  const token = env.TELEGRAM_BOT_TOKEN?.trim()
  const chatId = env.TELEGRAM_CHAT_ID?.trim()

  if (!token || !chatId || token === PLACEHOLDER || chatId === PLACEHOLDER) {
    return null
  }

  const app = env.TELEGRAM_APP_NAME?.trim() ?? ''

  return { token, chatId, app: app === '' ? 'app-sans-nom' : app }
}

/** Removes what must not leave the server: addresses, keys, database URLs, query strings. */
export function scrub(text: string): string {
  return text
    .replace(/postgres(?:ql)?:\/\/\S+/gi, '[database-url]')
    .replace(/rediss?:\/\/\S+/gi, '[redis-url]')
    .replace(/\bBearer\s+[\w.~+/=-]+/gi, 'Bearer [token]')
    .replace(/ya29\.[\w.-]+/g, '[access-token]')
    .replace(/1\/\/[\w.-]+/g, '[refresh-token]')
    .replace(/\b(?:sk|rk|pk|whsec|npg|re|cm)_[A-Za-z0-9_]{8,}/g, '[secret]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/(https?:\/\/[^\s?#"'<>]+)\?[^\s"'<>]*/g, '$1')
    .replace(/\b[A-Za-z0-9_-]{40,}\b/g, '[token]')
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const isProduction = () => process.env.NODE_ENV === 'production'

export function compose(alert: Alert, app: string, now = new Date()): string {
  const block = (text: string, max: number) => escapeHtml(scrub(text).slice(0, max))

  const lines = [
    `<b>[${escapeHtml(app)}] ${LAYER_NAMES[alert.layer]}</b>`,
    `<b>${block(alert.title, 200)}</b>`,
  ]
  if (alert.message) lines.push(`<pre>${block(alert.message, 1_200)}</pre>`)

  const context = Object.entries(alert.context ?? {}).filter(
    ([, value]) => value !== undefined && value !== '',
  )
  if (context.length) {
    lines.push(
      context
        .map(([key, value]) => `${escapeHtml(key)}: ${block(String(value), 200)}`)
        .join('\n'),
    )
  }

  if (alert.stack) lines.push(`<pre>${block(alert.stack, 1_400)}</pre>`)
  lines.push(`${process.env.NODE_ENV ?? '?'} · ${now.toISOString()}`)

  return lines.join('\n').slice(0, MAX_LENGTH)
}

// One process's memory is enough to stop a burst of the same error, and it
// needs no database, which may be the thing that is down.
const seen = new Map<string, number>()
const bursts = new Map<string, { start: number; count: number }>()
let budget = { start: 0, sent: 0 }

/** False if the same alert left under ten minutes ago, or this minute's budget is spent. */
export function allow(alert: Alert, now = Date.now()): boolean {
  const key = `${alert.layer}|${alert.title}|${(alert.message ?? '').slice(0, 120)}|${String(alert.context?.path ?? alert.context?.service ?? '')}`
  const last = seen.get(key)

  if (last !== undefined && now - last < DUPLICATE_MS) return false

  if (now - budget.start > 60_000) budget = { start: now, sent: 0 }
  if (budget.sent >= MAX_PER_MINUTE) return false

  budget.sent++
  seen.set(key, now)

  if (seen.size > 500) {
    for (const [k, at] of seen) if (now - at > DUPLICATE_MS) seen.delete(k)
  }
  return true
}

export function resetAlerts(): void {
  seen.clear()
  budget = { start: 0, sent: 0 }
  bursts.clear()
}

/** Sends the alert. Silent when unconfigured, outside production, duplicated, or on a network failure. */
export async function sendAlert(alert: Alert): Promise<void> {
  try {
    const config = telegramConfig()
    if (!config || (!alert.force && !isProduction()) || !allow(alert)) return

    await fetch(`https://api.telegram.org/bot${config.token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: config.chatId,
        text: compose(alert, config.app),
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    // A failed alert never goes back up.
  }
}

/** An alert from an exception: its name and message, the top of its stack as detail. */
export function alertError(
  error: unknown,
  base: Omit<Alert, 'title' | 'message' | 'stack'>,
): Promise<void> {
  // A sleeping database is expected on Railway and heals at the next plan.
  if (isUnreachable(error) || isTransientConnection(error)) return Promise.resolve()

  const e =
    error instanceof Error
      ? error
      : new Error(typeof error === 'string' ? error : 'Untyped error')
  const stack = e.stack
    ?.split('\n')
    .slice(1, 7)
    .map((line) => line.trim())
    .join('\n')

  const message = [e.message, ...innerErrors(e)].filter(Boolean).join('\n')

  return sendAlert({ ...base, title: e.name || 'Error', message, stack })
}

/**
 * Counts refusals of one kind (bad token, bad secret, rate limit) and alerts
 * once the count reaches `threshold` inside `windowMs`. One refusal is noise,
 * ten in a minute is someone guessing.
 */
export function noteRefusal(
  kind: string,
  context: Alert['context'] = {},
  { threshold = 10, windowMs = 60_000, now = Date.now() } = {},
): void {
  const entry = bursts.get(kind)

  if (!entry || now - entry.start > windowMs) {
    bursts.set(kind, { start: now, count: 1 })
    return
  }

  entry.count++
  if (entry.count === threshold) {
    void sendAlert({
      layer: 'security',
      title: `Burst of refusals: ${kind}`,
      message: `${String(threshold)} refusals in under ${String(Math.round(windowMs / 1000))} s`,
      context,
    })
  }
}

/**
 * Alerts on a crash before the process goes. Node's default for an uncaught
 * exception is to print and exit 1; this keeps that, after giving the alert
 * its four seconds. 'uncaughtExceptionMonitor' would not do: the exit comes
 * before the request finishes.
 */
export function watchProcess(layer: Layer = 'backend'): void {
  const fatal = (error: unknown, title: string) => {
    console.error(error)
    void alertError(error, { layer, context: { event: title } }).finally(() => {
      process.exit(1)
    })
  }

  process.on('uncaughtException', (error) => {
    fatal(error, 'uncaughtException')
  })
  process.on('unhandledRejection', (reason) => {
    fatal(reason, 'unhandledRejection')
  })
}
