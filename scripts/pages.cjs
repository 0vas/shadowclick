const fs = require('node:fs')
const path = require('node:path')
const root = path.join(__dirname, '..')
const site = path.join(root, 'web-dist')

require('./docs-page.cjs')
// Remove bundles left by older builds. Only publish these static entry points.
fs.rmSync(site, { recursive: true, force: true })
for (const file of ['index.html', 'join/index.html', 'docs/index.html', 'docs/es/index.html']) {
  const source = file.startsWith('docs/') ? 'release' : 'web'
  const dest = path.join(site, file)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(path.join(root, source, file), dest)
}
fs.cpSync(path.join(root, 'docs/assets'), path.join(site, 'docs/assets'), { recursive: true })
