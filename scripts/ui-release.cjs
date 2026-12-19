const fs = require('node:fs')
const path = require('node:path')
const { createPublicKey, sign } = require('node:crypto')
const { asset, runtime, decode } = require('../desktop/updates.cjs')

function bundle(dir, version, key) {
  const files = {}
  for (const name of fs.readdirSync(dir, { recursive: true })) {
    const file = path.join(dir, name)
    if (fs.statSync(file).isFile())
      files[name.split(path.sep).join('/')] = fs.readFileSync(file, 'base64')
  }
  const payload = JSON.stringify({ product: 'ShadowClick', version, runtime, files })
  const signature = sign(null, Buffer.from(payload), key).toString('base64')
  return JSON.stringify({ payload, signature })
}

if (require.main === module) {
  const command = process.argv[2]
  if (command === 'verify-key') {
    const key = createPublicKey(fs.readFileSync('desktop/update-public.pem'))
    const expected = process.env.UI_PUBLIC_KEY
    if (key.asymmetricKeyType !== 'ed25519' || !expected || !key.equals(createPublicKey(expected)))
      throw Error('The packaged key must match UI_PUBLIC_KEY')
  } else if (command === 'sign') {
    const raw = bundle('dist', require('../package.json').version, process.env.UI_PRIVATE_KEY)
    decode(raw, fs.readFileSync('desktop/update-public.pem'))
    fs.mkdirSync('release', { recursive: true })
    fs.writeFileSync(path.join('release', asset), raw)
  } else throw Error('Expected verify-key or sign')
}
module.exports = { bundle }
