const { generateKeyPairSync, publicEncrypt, privateDecrypt, createHmac } = require('node:crypto')

// Only the guest holds this run's private key, in memory. The public artifact is
// a single small RSA-OAEP envelope, never the room URL, password or PIN.
function identity() {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 4096 })
  return {
    key: publicKey.export({ type: 'spki', format: 'pem' }),
    open(ciphertext) {
      const bytes = privateDecrypt(
        { key: privateKey, oaepHash: 'sha256' },
        Buffer.from(ciphertext, 'base64'),
      )
      return JSON.parse(bytes.toString())
    },
  }
}
function seal(key, data) {
  return publicEncrypt({ key, oaepHash: 'sha256' }, Buffer.from(JSON.stringify(data))).toString(
    'base64',
  )
}
function receipt(password, digits) {
  const pin = digits.replace(/\s+/g, '')
  if (!/^\d{6}$/.test(pin)) throw Error('Invalid verification number')
  return createHmac('sha256', password)
    .update('shadowclick/ci/pin/' + pin)
    .digest('hex')
}
module.exports = { identity, seal, receipt }
