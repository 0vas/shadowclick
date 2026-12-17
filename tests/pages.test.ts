import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'

test('Pages exports only the guide, desktop invitation and entry redirect', () => {
  execFileSync(process.execPath, ['scripts/pages.cjs'])
  assert.deepEqual(readdirSync('web-dist').sort(), ['docs', 'index.html', 'join'])
  assert.deepEqual(readdirSync('web-dist/join'), ['index.html'])
  assert.equal(
    readFileSync('web-dist/join/index.html', 'utf8'),
    readFileSync('web/join/index.html', 'utf8'),
  )
  for (const lang of ['', 'es/']) {
    assert.match(readFileSync('web-dist/docs/' + lang + 'index.html', 'utf8'), /id="architecture"/)
  }
  const root = readFileSync('web-dist/index.html', 'utf8')
  assert.match(root, /href="\.\/docs\/"/)
  assert.doesNotMatch(root, /<form|<input|<script src|phone\.tsx|#join=/i)
})
