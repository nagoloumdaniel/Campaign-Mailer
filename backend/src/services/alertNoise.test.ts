import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  isBrowserNoise,
  isExtensionViolation,
  isTransientConnection,
} from './alertNoise.js'

describe('isTransientConnection', () => {
  it('recognises dropped PostgreSQL and Redis connections', () => {
    assert.equal(
      isTransientConnection(Object.assign(new Error('x'), { code: 'ECONNRESET' })),
      true,
    )
    assert.equal(
      isTransientConnection(new Error('Connection terminated unexpectedly')),
      true,
    )
    assert.equal(isTransientConnection(new Error('Connection is closed.')), true)
    assert.equal(
      isTransientConnection({ errors: [{ code: 'ECONNRESET' }, { code: 'EPIPE' }] }),
      true,
    )
  })

  it('keeps real failures loud', () => {
    assert.equal(
      isTransientConnection(new Error('relation "users" does not exist')),
      false,
    )
    assert.equal(
      isTransientConnection(Object.assign(new Error('x'), { code: '42P01' })),
      false,
    )
    assert.equal(
      isTransientConnection({ errors: [{ code: 'ECONNRESET' }, { code: 'EACCES' }] }),
      false,
    )
    assert.equal(isTransientConnection(null), false)
    assert.equal(isTransientConnection('text'), false)
  })
})

describe('isBrowserNoise', () => {
  it('drops what the application cannot act on', () => {
    for (const title of [
      'ResizeObserver loop completed with undelivered notifications.',
      'Script error.',
      'TypeError: Failed to fetch',
      'TypeError: Load failed',
      'Failed to fetch dynamically imported module',
    ]) {
      assert.equal(isBrowserNoise({ title }), true, title)
    }
    assert.equal(
      isBrowserNoise({
        title: 'Error',
        stack: 'at x (chrome-extension://abc/inject.js:1:1)',
      }),
      true,
    )
  })

  it('keeps a real application error', () => {
    assert.equal(
      isBrowserNoise({
        title: 'TypeError',
        message: "Cannot read properties of undefined (reading 'id')",
      }),
      false,
    )
  })
})

describe('isExtensionViolation', () => {
  it('tells an extension from the application', () => {
    assert.equal(isExtensionViolation('chrome-extension://abc/x.js'), true)
    assert.equal(isExtensionViolation('https://evil.example/x.js'), false)
    assert.equal(isExtensionViolation('inline'), false)
    assert.equal(isExtensionViolation(undefined), false)
  })
})
