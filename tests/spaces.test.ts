import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeWindows } from '../desktop/spaces.cjs'

test('macOS ofrece también la presentación de otro escritorio y valida por ID sin duplicar títulos', () => {
  const main = { id: 'window:12:0', name: 'Brave', image: 'preview' }
  const extra = { id: 'window:13:0', name: 'Brave', image: 'other' }
  const merged = mergeWindows(
    [main],
    [
      extra,
      { ...main, id: 'window:12:1' },
      { ...extra, id: 'window:14:0' },
      { ...extra, id: 'screen:0:0' },
    ],
    new Set(['14']),
  )
  assert.deepEqual(merged, [{ ...extra, otherSpace: true }, main])
  assert.deepEqual(mergeWindows([main], [], new Set()), [main])
})
