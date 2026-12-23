const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('desktop', {
  uiReady: () => ipcRenderer.invoke('uiReady'),
  checkUpdate: () => ipcRenderer.invoke('checkUpdate'),
  cancelUpdate: () => ipcRenderer.invoke('cancelUpdate'),
  installUpdate: (version) => ipcRenderer.invoke('installUpdate', version),
  onUpdateProgress(callback) {
    const listener = (_, percent) => callback(percent)
    ipcRenderer.on('updateProgress', listener)
    return () => ipcRenderer.removeListener('updateProgress', listener)
  },
  applyUpdate: () => ipcRenderer.invoke('applyUpdate'),
  platform: process.platform,
  locale: process.argv.find((a) => a.startsWith('--sc-locale='))?.split('=')[1],
  appearance: (language, theme) => ipcRenderer.invoke('appearance', language, theme),
  openWebsite: () => ipcRenderer.invoke('openWebsite'),
  shareEmail: () => ipcRenderer.invoke('shareEmail'),
  shareWhatsApp: () => ipcRenderer.invoke('shareWhatsApp'),
  permissions: () => ipcRenderer.invoke('permissions'),
  requestPermissions: () => ipcRenderer.invoke('requestPermissions'),
  restart: () => ipcRenderer.invoke('restart'),
  openSettings: (kind) => ipcRenderer.invoke('openSettings', kind),
  onSpaceChanged(callback) {
    const listen = () => callback()
    ipcRenderer.on('spaceChanged', listen)
    return () => ipcRenderer.removeListener('spaceChanged', listen)
  },
  sources: (scope) => ipcRenderer.invoke('sources', scope),
  openRoom: (host, key) => ipcRenderer.invoke('openRoom', host, key),
  onPacket: (callback) => {
    const listen = (_, msg) => callback(msg)
    ipcRenderer.on('packet', listen)
    return () => ipcRenderer.removeListener('packet', listen)
  },
  sendPacket: (id, data) => ipcRenderer.invoke('sendPacket', id, data),
  dial: (link) => ipcRenderer.invoke('dial', link),
  joinRoom: (invitation) => ipcRenderer.invoke('joinRoom', invitation),
  copy: (invitation) => ipcRenderer.invoke('copy', invitation),
  onInvite: (callback) => {
    let active = true
    const check = async () => {
      const url = await ipcRenderer.invoke('takeInvite')
      if (active && url) callback(url)
    }
    ipcRenderer.on('invitation', check)
    void check()
    return () => {
      active = false
      ipcRenderer.removeListener('invitation', check)
    }
  },
  pin: (enabled) => ipcRenderer.invoke('pin', enabled),
  compact: (value) => ipcRenderer.invoke('compact', value),
  minimize: () => ipcRenderer.invoke('minimize'),
  close: () => ipcRenderer.invoke('close'),
  prepare: (target) => ipcRenderer.invoke('prepare', target),
  start: () => ipcRenderer.invoke('start'),
  pause: () => ipcRenderer.invoke('pause'),
  ticket: () => ipcRenderer.invoke('ticket'),
  click: (ticket, back) => ipcRenderer.invoke('click', ticket, back === true),
  cancelOpen: () => ipcRenderer.invoke('cancelOpen'),
  stop: () => ipcRenderer.invoke('stop'),
  onStop(callback) {
    const listener = (_, reason) => callback(reason)
    ipcRenderer.on('stopped', listener)
    return () => ipcRenderer.removeListener('stopped', listener)
  },
})
