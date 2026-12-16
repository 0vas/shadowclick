// Keep the desktop bundle and build outputs outside the public Pages artifact.
const fs = require('node:fs')
const path = require('node:path')
const root = path.join(__dirname, '..')
const site = path.join(root, 'web-dist')

require('./docs-page.cjs')
fs.cpSync(path.join(root, 'docs/assets'), path.join(site, 'docs/assets'), { recursive: true })
for (const file of ['docs/index.html', 'docs/es/index.html']) {
  const dest = path.join(site, file)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(path.join(root, 'release', file), dest)
}
for (const file of ['index.html', 'join/index.html', 'mark.svg', 'licenses/packages.txt']) {
  if (!fs.statSync(path.join(site, file)).isFile()) throw Error('Missing Pages file ' + file)
}
