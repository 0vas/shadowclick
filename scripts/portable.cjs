const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const { gzipSync } = require('node:zlib')
const { version } = require('../package.json')
const root = execFileSync('go', ['env', 'GOROOT'], { encoding: 'utf8' }).trim()
fs.mkdirSync('build', { recursive: true })
fs.mkdirSync('release', { recursive: true })
execFileSync(
  'go',
  [
    'build',
    '-trimpath',
    '-ldflags=-s -w',
    '-o',
    '../build/guest.wasm',
    'guest_js.go',
    'channel.go',
  ],
  { cwd: 'relay', env: { ...process.env, GOOS: 'js', GOARCH: 'wasm' } },
)
const payload = gzipSync(fs.readFileSync('build/guest.wasm')).toString('base64')
const out = require('esbuild').buildSync({
  entryPoints: ['src/portable.tsx'],
  jsx: 'automatic',
  format: 'iife',
  bundle: true,
  write: false,
  minify: true,
  outdir: 'build',
  loader: { '.woff': 'dataurl', '.woff2': 'dataurl' },
}).outputFiles
const css = out.find((f) => f.path.endsWith('.css')).text
const app = out.find((f) => f.path.endsWith('.js')).text
const js = [
  fs.readFileSync(root + '/lib/wasm/wasm_exec.js', 'utf8'),
  `
window.shadowReady=(async()=>{
 const go=new Go()
 const data=Uint8Array.from(atob('${payload}'),c=>c.charCodeAt(0))
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
 const {instance}=await WebAssembly.instantiate(await new Response(stream).arrayBuffer(),go.importObject)
 go.run(instance)
})()
window.shadowReady.catch(()=>{})
`,
  app,
]
  .join('\n;\n')
  .replace(/<\/script/gi, '<\\/script')
const hash = createHash('sha256').update(js).digest('base64')
const socketDir = execFileSync(
  'go',
  ['list', '-m', '-f', '{{.Dir}}', 'github.com/coder/websocket'],
  { cwd: 'relay', encoding: 'utf8' },
).trim()
const notices = [
  fs.existsSync(root + '/LICENSE') ? root + '/LICENSE' : root + '/../LICENSE',
  socketDir + '/LICENSE.txt',
  ...['react', 'react-dom', 'scheduler', 'lucide-react'].map(
    (pkg) => 'node_modules/' + pkg + '/LICENSE',
  ),
  ...['anton', 'archivo', 'dm-mono'].map((font) => 'public/licenses/' + font + '.txt'),
]
  .map((file) => fs.readFileSync(file, 'utf8'))
  .join('\n\n')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
const file = 'release/ShadowClick-Mando-' + version + '.html'
fs.writeFileSync(
  file,
  `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}' 'wasm-unsafe-eval';style-src 'unsafe-inline';img-src data:;font-src data:; connect-src wss://*.app.lhr.life wss://*.trycloudflare.com;form-action 'none';base-uri 'none'">
<title>ShadowClick · Invitado</title><style>${css}
.shell.portable{--w:328px;--h:464px}
.portable header{gap:6px;padding:0 18px;font-size:11px}
.portable header strong{margin-right:auto;font-size:14px}
.portable .flow{padding-top:22px}
.portable .dial{height:218px;width:218px}
</style><body><div id="root"></div><script>${js}</script><template id="licenses">${notices}</template></body></html>`,
)
console.log(file)
