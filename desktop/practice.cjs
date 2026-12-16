const { contextBridge, ipcRenderer } = require('electron')
// The initial appearance can arrive before React subscribes.
let current, listener
ipcRenderer.on('appearance', (_, language, theme) => {
  current = [language, theme]
  listener?.(...current)
})
contextBridge.exposeInMainWorld('practice', {
  onAppearance(callback) {
    listener = callback
    if (current) listener(...current)
    return () => {
      listener = undefined
    }
  },
})
