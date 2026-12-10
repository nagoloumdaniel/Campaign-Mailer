import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'

import {
  allow,
  compose,
  noteRefusal,
  resetAlerts,
  scrub,
  sendAlert,
  telegramConfig,
  type Alert,
} from './telegramAlerts.js'

const alert = (over: Partial<Alert> = {}): Alert => ({
  layer: 'api',
  title: 'Error',
  message: 'boom',
  ...over,
})

describe('scrub', () => {
  it('removes addresses, tokens, database URLs and query strings', () => {
    const text = scrub(
      [
        'for ana@example.com',
        'postgresql://user:pw@host/db?sslmode=verify-full',
        'Bearer abc.def-ghi',
        'ya29.a0AfH6SMB-token',
        'sk_live_abcdefghijkl',
        'GET https://x.dev/cb?code=4/0AY0e&state=s',
        'a'.repeat(45),
      ].join(' '),
    )

    for (const secret of [
      'ana@',
      'user:pw',
      'abc.def',
      'ya29',
      'sk_live',
      'code=4',
      'aaaaaaaaaa',
    ]) {
      assert.ok(!text.includes(secret), `${secret} leaked: ${text}`)
    }
    assert.ok(text.includes('https://x.dev/cb'))
  })
})

describe('compose', () => {
  it('starts with the app and the layer, escapes HTML and stays under the limit', () => {
    const out = compose(
      alert({
        layer: 'service',
        title: '<b>x</b>',
        message: 'y'.repeat(5_000),
        stack: 'z'.repeat(5_000),
      }),
      'Campaign Mailer',
      new Date('2026-12-10T10:00:00Z'),
    )

    assert.ok(out.startsWith('<b>[Campaign Mailer] SERVICE INTEGRE</b>'))
    assert.ok(out.includes('&lt;b&gt;x&lt;/b&gt;'))
    assert.ok(out.length <= 3_800)
  })
})

describe('allow', () => {
  beforeEach(resetAlerts)

  it('drops the same alert for ten minutes, then lets it through', () => {
    assert.equal(allow(alert(), 0), true)
    assert.equal(allow(alert(), 9 * 60_000), false)
    assert.equal(allow(alert(), 10 * 60_000 + 1), true)
  })

  it('caps a minute at fifteen different alerts', () => {
    const results = Array.from({ length: 17 }, (_, i) =>
      allow(alert({ title: `e${String(i)}` }), 1_000),
    )
    assert.equal(results.filter(Boolean).length, 15)
  })
})

describe('telegramConfig', () => {
  it('is off while a variable is missing or still A_REMPLIR', () => {
    assert.equal(telegramConfig({}), null)
    assert.equal(
      telegramConfig({ TELEGRAM_BOT_TOKEN: 'A_REMPLIR', TELEGRAM_CHAT_ID: '1' }),
      null,
    )
    assert.deepEqual(
      telegramConfig({
        TELEGRAM_BOT_TOKEN: 't',
        TELEGRAM_CHAT_ID: '1',
        TELEGRAM_APP_NAME: 'App',
      }),
      { token: 't', chatId: '1', app: 'App' },
    )
  })
})

describe('sendAlert', () => {
  it('never throws, and sends nothing outside production', async () => {
    const original = globalThis.fetch
    let calls = 0
    globalThis.fetch = () => {
      calls++
      return Promise.reject(new Error('network'))
    }
    process.env.TELEGRAM_BOT_TOKEN = 't'
    process.env.TELEGRAM_CHAT_ID = '1'
    resetAlerts()

    try {
      await sendAlert(alert())
      assert.equal(calls, 0)
      await sendAlert(alert({ force: true }))
      assert.equal(calls, 1)
    } finally {
      globalThis.fetch = original
      delete process.env.TELEGRAM_BOT_TOKEN
      delete process.env.TELEGRAM_CHAT_ID
    }
  })
})

describe('noteRefusal', () => {
  it('stays quiet under the threshold', () => {
    resetAlerts()
    for (let i = 0; i < 5; i++) noteRefusal('t', {}, { now: 1_000 + i })
    assert.equal(
      allow(
        alert({
          layer: 'security',
          title: 'Burst of refusals: t',
          message: '10 refusals in under 60 s',
        }),
        2_000,
      ),
      true,
    )
  })
})
