import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const req = createRequire(import.meta.url)
test('public route uses both packaged runners after local tests and excludes PRs', () => {
  const workflow = req('js-yaml').load(readFileSync('.github/workflows/desktop.yml', 'utf8'))
  const job = workflow.jobs.internet
  assert.equal(job?.needs, 'desktop')
  assert.deepEqual(job.strategy.matrix.os, ['ubuntu-latest', 'windows-latest'])
  assert.match(job.if, /github.event_name == 'push'/)
  assert.match(job.if, /0vas\/shadowclick/)
  assert.doesNotMatch(JSON.stringify(job), /secrets\.|continue-on-error/)
  assert.equal(job.steps.at(-1).uses, './scripts/wan')
  const action = req('js-yaml').load(readFileSync('scripts/wan/action.yml', 'utf8'))
  assert.deepEqual(action.runs, { using: 'node24', main: 'run.cjs' })
  for (const os of ['Linux', 'Windows'])
    assert.ok(job.steps.some((s: any) => s.if?.includes(os) && s.run?.includes('SC_BINARY=')))
})
test('the invitation is sealed to an ephemeral recipient and the receipt is bound to six digits', () => {
  const { identity, seal, receipt } = req('../scripts/wan/privacy.cjs')
  const guest = identity()
  const privateRoom = { invitation: 'https://private.invalid/#room', password: 'do not disclose' }
  const blob = seal(guest.key, privateRoom)
  for (const s of Object.values(privateRoom)) assert.ok(!blob.includes(s))
  assert.deepEqual(guest.open(blob), privateRoom)
  assert.throws(() => identity().open(blob))
  assert.throws(() => guest.open('0000' + blob.slice(4)))
  assert.equal(receipt('secret', '001 025'), receipt('secret', '001025'))
  assert.notEqual(receipt('secret', '001025'), receipt('secret', '001026'))
  assert.notEqual(receipt('wrong', '001025'), receipt('secret', '001025'))
  assert.throws(() => receipt('secret', ''))
})
test('tunnel diagnostics never include the invitation or provider response', async () => {
  const { diagnose } = req('../scripts/wan/diagnose.cjs')
  const secret = 'must-not-appear'
  const room = { host: 'sample.app.lhr.life', key: secret }
  const { EventEmitter } = req('node:events')
  for (const event of ['upgrade', 'response', 'error']) {
    const request = (options: any) => {
      assert.match(options.path, /^\/room\/[a-f0-9]{64}$/)
      assert.equal(options.hostname, room.host)
      const req = new EventEmitter()
      req.end = () =>
        req.emit(
          event,
          { statusCode: 403, body: secret, code: secret, destroy() {} },
          { destroy() {} },
        )
      return req
    }
    const message = await diagnose(room, request)
    assert.equal(
      message,
      { upgrade: 'WSS available', response: 'HTTP 403', error: 'Connection error' }[event],
    )
  }
})

test('a listed coordination file can take a moment to become downloadable', async () => {
  const { download } = req('../scripts/wan/download.cjs')
  const missing = Object.assign(new Error(), { name: 'ArtifactNotFoundError' })
  const attempts: number[] = []
  const client = {
    async downloadArtifact(id: number, { path }: { path: string }) {
      assert.equal(path, 'in-offer')
      attempts.push(id)
      if (attempts.length === 1) throw missing
    },
  }
  const wait = async () => {}
  await download(client, 42, 'in-offer', wait)
  assert.deepEqual(attempts, [42, 42])
  for (const error of [new Error('access denied'), missing]) {
    let count = 0
    await assert.rejects(
      download(
        {
          async downloadArtifact() {
            count++
            throw error
          },
        },
        42,
        'in-offer',
        wait,
      ),
      error,
    )
    assert.equal(count, error === missing ? 4 : 1)
  }
})

test('WAN checks allow only a verified address rotation within the same room', () => {
  const { sameRoom } = req('../scripts/wan/diagnose.cjs')
  const { makeConnection } = req('../desktop/connection.cjs')
  const link = makeConnection('first.app.lhr.life', 'a'.repeat(22), 'b'.repeat(64))
  const next = link.replace('first.', 'second.')
  assert.equal(sameRoom(link, link), true)
  assert.equal(sameRoom(link, next), true)
  assert.equal(sameRoom(link, next.replace('aaa', 'ccc')), false)
  assert.equal(sameRoom(link, next.replace('bbb', 'ccc')), false)
  assert.equal(sameRoom(link, next.replace('app.lhr.life', 'trycloudflare.com')), false)
  assert.equal(sameRoom('', ''), false)
})
