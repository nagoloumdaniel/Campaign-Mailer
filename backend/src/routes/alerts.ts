import express, { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'

import { isBrowserNoise, isExtensionViolation } from '../services/alertNoise.js'
import { sendAlert } from '../services/telegramAlerts.js'

const clientErrorSchema = z.object({
  title: z.string().min(1).max(200),
  message: z.string().max(1_200).optional(),
  stack: z.string().max(4_000).optional(),
  // A path, never a URL with a query string: scrubbed again before sending.
  path: z.string().max(200).optional(),
  source: z.enum(['window.onerror', 'unhandledrejection', 'react']).optional(),
})

const cspFields = z.object({
  'violated-directive': z.string().optional(),
  effectiveDirective: z.string().optional(),
  'blocked-uri': z.string().optional(),
  blockedURL: z.string().optional(),
  'document-uri': z.string().optional(),
  documentURL: z.string().optional(),
})

/**
 * The two shapes a browser sends: `{ "csp-report": {...} }` for report-uri, and
 * `[{ "type": "csp-violation", "body": {...} }]` for the Reporting API.
 */
const cspReportSchema = z
  .union([
    z.object({ 'csp-report': cspFields }).transform((r) => r['csp-report']),
    z
      .array(z.object({ body: cspFields }))
      .min(1)
      .transform((r) => r[0]?.body ?? {}),
  ])
  .transform((f) => ({
    directive: f['violated-directive'] ?? f.effectiveDirective,
    blocked: f['blocked-uri'] ?? f.blockedURL,
    page: f['document-uri'] ?? f.documentURL,
  }))

/**
 * Two doors for alerts that start outside the server.
 *
 * POST /client relays what the browser caught, so the bot token never reaches
 * the bundle. POST /csp receives the browser's Content-Security-Policy
 * violation reports (`report-uri`). Both are open to anyone, so a request can
 * only ever produce a scrubbed alert, and the module's duplicate filter and its
 * 15 a minute cap bound what a stranger can send to the chat.
 */
export function createAlertsRouter(): Router {
  const router = Router()

  router.use(
    rateLimit({
      windowMs: 60_000,
      limit: 20,
      standardHeaders: false,
      legacyHeaders: false,
      message: { error: 'Too many requests' },
    }),
  )

  router.post('/client', express.json({ limit: '8kb' }), (req, res) => {
    const parsed = clientErrorSchema.safeParse(req.body)

    if (parsed.success) {
      const { title, message, stack, path, source } = parsed.data

      if (!isBrowserNoise({ title, message, stack })) {
        void sendAlert({
          layer: 'frontend',
          title,
          message,
          stack,
          context: { path, source },
        })
      }
    }

    // 204 whether it parsed or not: the browser can do nothing with an answer.
    res.status(204).end()
  })

  router.post(
    '/csp',
    // The two media types browsers use for CSP reports.
    express.json({
      limit: '8kb',
      type: ['application/csp-report', 'application/reports+json'],
    }),
    (req, res) => {
      const parsed = cspReportSchema.safeParse(req.body)

      if (parsed.success && !isExtensionViolation(parsed.data.blocked)) {
        const { directive, blocked, page } = parsed.data

        void sendAlert({
          layer: 'security',
          title: 'CSP violation',
          message: directive,
          context: { blocked, page },
        })
      }

      res.status(204).end()
    },
  )

  return router
}
