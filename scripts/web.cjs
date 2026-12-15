const fs = require('node:fs')
fs.copyFileSync('public/mark.svg', 'web-dist/mark.svg')
fs.cpSync('public/licenses', 'web-dist/licenses', { recursive: true })
fs.writeFileSync('web-dist/.nojekyll', '')
const packages = [
  'react', 'react-dom', 'scheduler', 'peerjs', 'webrtc-adapter', 'sdp',
  'eventemitter3', 'peerjs-js-binarypack', 'lucide-react', '@msgpack/msgpack',
]
const notices = packages.map((name) => {
  const root = 'node_modules/' + name
  const file = fs.readdirSync(root).find((f) => /^LICENSE(\.md)?$/i.test(f))
  return name + '\n' + fs.readFileSync(root + '/' + file, 'utf8')
})
fs.writeFileSync('web-dist/licenses/packages.txt', notices.join('\n\n'))
fs.cpSync('web/join','web-dist/join',{recursive:true})
