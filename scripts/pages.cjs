const fs = require('node:fs')
const path = require('node:path')
const root = path.join(__dirname, '..')
const site = path.join(root, 'web-dist')

require('./docs-page.cjs')
const search = require('./search.cjs')
// Remove bundles left by older builds. Only publish these static entry points.
fs.rmSync(site, { recursive: true, force: true })
for (const file of ['index.html', 'docs/index.html', 'docs/es/index.html']) {
  const lang = file === 'index.html' ? null : file.includes('/es/') ? 'es' : 'en'
  const source = lang ? root : path.join(root, 'web')
  const dest = path.join(site, file)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, search.page(fs.readFileSync(path.join(source, file), 'utf8'), lang))
}
fs.writeFileSync(path.join(site, 'sitemap.xml'), search.sitemap)
fs.cpSync(path.join(root, 'docs/assets'), path.join(site, 'docs/assets'), { recursive: true })

// Keep the existing invitation URL. Compile only the guest side of the
// desktop TLS channel and load it on demand, after the guest elects to join.
async function buildGuest() {
  const { execFileSync } = require('node:child_process')
  const { createHash } = require('node:crypto')
  const { gzipSync } = require('node:zlib')
  const { build } = await import('vite')
  // Publish the desktop practice entry without Electron or the room transport.
  const demo = path.join(site, 'demo')
  await build({
    configFile: false,
    root,
    publicDir: false,
    base: './',
    esbuild: { jsx: 'automatic' },
    build: {
      outDir: demo,
      rollupOptions: { input: path.join(root, 'practice.html') },
    },
  })
  fs.renameSync(path.join(demo, 'practice.html'), path.join(demo, 'index.html'))
  const entry = path.join(root, 'web/join')
  const out = path.join(site, 'join')
  await build({
    configFile: false,
    root: entry,
    publicDir: false,
    base: './',
    esbuild: { jsx: 'automatic' },
    build: { outDir: out, emptyOutDir: true, target: 'es2020' },
  })
  for (const name of ['three.txt', 'uqr.txt']) {
    fs.cpSync(path.join(root, 'public/licenses', name), path.join(out, 'licenses', name))
  }
  const cwd = path.join(root, 'relay')
  const wasm = path.join(out, 'guest.wasm')
  const goroot = execFileSync('go', ['env', 'GOROOT'], { cwd, encoding: 'utf8' }).trim()
  execFileSync(
    'go',
    ['build', '-trimpath', '-ldflags=-s -w', '-o', wasm, 'guest_js.go', 'channel.go'],
    { cwd, env: { ...process.env, GOOS: 'js', GOARCH: 'wasm' }, stdio: 'inherit' },
  )
  fs.writeFileSync(wasm + '.gz', gzipSync(fs.readFileSync(wasm)))
  const script = [path.join(goroot, 'lib/wasm/wasm_exec.js'), path.join(entry, 'frame.js')]
    .map((file) => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n'))
    .join('\n;\n')
  const hash = createHash('sha256').update(script).digest('base64')
  const policy =
    "default-src 'none'; script-src 'sha256-" +
    hash +
    "' 'wasm-unsafe-eval'; connect-src wss://*.trycloudflare.com wss://*.app.lhr.life; base-uri 'none'; form-action 'none'"
  fs.writeFileSync(
    path.join(out, 'transport.html'),
    '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="' +
      policy +
      '"><script>' +
      script +
      '</script>',
  )
}
buildGuest().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
