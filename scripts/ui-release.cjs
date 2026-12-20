const fs = require('node:fs')
const path = require('node:path')
const { createHash, createPublicKey, sign } = require('node:crypto')
const { asset, runtime, decode } = require('../desktop/updates.cjs')

async function installersFor(dir, names) {
  const installers = {}
  for (const [platform, name] of Object.entries(names)) {
    const file = path.join(dir, name)
    const size = fs.statSync(file).size
    if (!size) throw Error('Empty installer')
    const hash = createHash('sha512')
    for await (const chunk of fs.createReadStream(file)) hash.update(chunk)
    installers[platform] = { size, sha512: hash.digest('base64') }
  }
  return installers
}

function bundle(dir, version, key, installers) {
  const files = {}
  for (const name of fs.readdirSync(dir, { recursive: true })) {
    const file = path.join(dir, name)
    if (fs.statSync(file).isFile())
      files[name.split(path.sep).join('/')] = fs.readFileSync(file, 'base64')
  }
  const payload = JSON.stringify({ product: 'ShadowClick', version, runtime, files, installers })
  const signature = sign(null, Buffer.from(payload), key).toString('base64')
  return JSON.stringify({ payload, signature })
}

async function main() {
  const command = process.argv[2]
  if (command === 'verify-key') {
    const key = createPublicKey(fs.readFileSync('desktop/update-public.pem'))
    const expected = process.env.UI_PUBLIC_KEY
    if (key.asymmetricKeyType !== 'ed25519' || !expected || !key.equals(createPublicKey(expected)))
      throw Error('The packaged key must match UI_PUBLIC_KEY')
  } else if (command === 'sign') {
    const { version } = require('../package.json')
    const installers = await installersFor('release', {
      darwin: 'ShadowClick-' + version + '-mac-update.zip',
      win32: 'ShadowClick Setup ' + version + '.exe',
      linux: 'ShadowClick-' + version + '.AppImage',
    })
    const raw = bundle('dist', version, process.env.UI_PRIVATE_KEY, installers)
    decode(raw, fs.readFileSync('desktop/update-public.pem'))
    fs.mkdirSync('release', { recursive: true })
    fs.writeFileSync(path.join('release', asset), raw)
  } else throw Error('Expected verify-key or sign')
}
if (require.main === module) void main()
module.exports = { bundle, installersFor }
