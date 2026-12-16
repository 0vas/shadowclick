// Test-only clients share the certificate policy of the real guest process.
const { contextBridge } = require('electron')
contextBridge.exposeInMainWorld('desktop', {
  locale:'es',
  stop: async () => {},
  onStop: () => () => {},
  joinRoom: async (invitation) => {
    const url = new URL(invitation)
    const [host, secret] = url.hash.slice(1).split('/')
    return { host, key: secret.split('.')[0] }
  },
})
