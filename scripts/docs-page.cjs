// Export each guide as one standalone HTML file, including its artwork and fonts.
const { readFileSync, mkdirSync, writeFileSync } = require('node:fs')
const { join, extname } = require('node:path')
const docs = join(__dirname, '../docs')
const assets = join(docs, 'assets')
const read = (file) => readFileSync(join(assets, file), 'utf8')
const types = { '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }
function inline(file) {
  const type = types[extname(file)]
  if (!type || !/^[\w.-]+$/.test(file)) throw Error('Unknown asset ' + file)
  return 'data:' + type + ';base64,' + readFileSync(join(assets, file)).toString('base64')
}
const css = read('guide.css').replace(
  /url\((['"]?)([\w.-]+)\1\)/g,
  (_, quote, file) => 'url(' + inline(file) + ')',
)
const js = read('guide.js')
const licenses = ['anton', 'archivo', 'mochiy'].map((font) => read(font + '.txt')).join('\n')
for (const dir of ['', 'es']) {
  const html = readFileSync(join(docs, dir, 'index.html'), 'utf8')
    .replace(/href="(?:\.\.\/)+demo\//g, 'href="https://shadowclick.0vas.com/demo/')
    .replace(/<link rel="stylesheet" [^>]+>/, () => '<style>\n' + css + '\n</style>')
    .replace(/<script src="[^"]*guide.js" defer><\/script>/, '')
    .replace(/src="(?:\.\.\/)?assets\/([\w.-]+)"/g, (_, file) => 'src="' + inline(file) + '"')
    .replace(
      '</body>',
      () =>
        '<script>\n' +
        js +
        '\n</script>\n<!--\n' +
        licenses.replaceAll('--', '—') +
        '\n-->\n</body>',
    )
  if (/<script src=|<link rel="stylesheet"|<img[^>]+src="(?!data:)/.test(html))
    throw Error('External dependencies')
  const out = join(__dirname, '../release/docs', dir)
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'index.html'), html)
}
