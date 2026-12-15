const { execFile } = require('node:child_process')
const { promisify } = require('node:util')
const path = require('node:path')

function mergeWindows(visible, extra, own) {
  const ids = new Set([...own, ...visible.map((s) => s.id.split(':')[1])])
  const missing = []
  for (const s of extra) {
    const id = /^window:(\d+):[01]$/.exec(s.id)?.[1]
    if (!id || ids.has(id) || !s.name) continue
    ids.add(id)
    missing.push({ ...s, otherSpace: true })
  }
  return [...missing, ...visible]
}

async function otherSpaces(packaged, verify) {
  const root = packaged ? process.resourcesPath : path.join(__dirname, '../build')
  const run = async (mode) => {
    const { stdout } = await promisify(execFile)(path.join(root, 'shadow-spaces'), [mode], {
      timeout: mode === 'preview' ? 3200 : 1700,
      maxBuffer: 4 * 1024 * 1024,
    })
    const parsed = JSON.parse(stdout)
    return Array.isArray(parsed) ? parsed : []
  }
  // A slow or unavailable image must not prevent selecting by window number.
  if (!verify) {
    try {
      return await run('preview')
    } catch {}
  }
  return run('list').catch(() => [])
}
module.exports = { mergeWindows, otherSpaces }
