import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createInvite, inviteFromHash, inviteLink } from '../src/auth'

test('el QR usa únicamente el origen HTTPS del mando y nunca envía la clave al servidor', () => {
  const secret = createInvite()
  const url = new URL(inviteLink(secret))
  assert.equal(url.origin, 'https://0vas.github.io')
  assert.equal(url.pathname, '/shadowclick/')
  assert.equal(url.search, '')
  assert.equal(inviteFromHash(url.hash), secret)
  url.hash = ''
  assert.equal(url.href, 'https://0vas.github.io/shadowclick/')
})

test('enlaces incorrectos y fragmentos ambiguos no abren la sala', () => {
  const secret = createInvite()
  for (const value of [
    '#join=123',
    '#' + secret,
    '#join=' + secret + '&redirect=evil',
    '#join=' + secret + '%20',
    '#join= ' + secret,
  ])
    assert.equal(inviteFromHash(value), null)
  assert.throws(() => inviteLink('https://example.org'))
})
