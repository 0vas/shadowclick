const fs = require('node:fs')
const path = require('node:path')
const { createUpdater } = require('./updates.cjs')

function liveUI(app, win, idle) {
  const keyFile = path.join(__dirname, 'update-public.pem')
  const test = !app.isPackaged && process.env.SHADOWCLICK_TEST
  const key = test
    ? process.env.SHADOWCLICK_TEST_KEY
    : fs.existsSync(keyFile) && fs.readFileSync(keyFile, 'utf8')
  const updater = createUpdater(app.getPath('userData'), app.getVersion(), key, (...args) =>
    fetch(...args),
  )
  const bundled = path.join(__dirname, '../dist')
  let root = bundled
  let loading
  let notice
  let installing
  const file = (name) => path.join(root, name)
  const clean = (dir) => {
    if (dir && dir !== bundled) fs.rm(dir, { recursive: true, force: true }, () => {})
  }

  // Only load files reconstructed from verified bytes, never an old extracted directory.
  function load(data, raw) {
    const previous = root
    let next
    function rollback() {
      if (loading?.data !== data) return
      clearTimeout(loading.timer)
      loading = undefined
      if (!raw) updater.discard()
      root = previous
      clean(next)
      notice = 'failed'
      void win.loadFile(file('index.html'))
    }
    loading = { data, raw, previous, rollback, timer: setTimeout(rollback, 12000) }
    try {
      next = fs.mkdtempSync(path.join(app.getPath('temp'), 'shadowclick-ui-'))
      for (const [name, value] of Object.entries(data.files)) {
        const dest = path.join(next, name)
        fs.mkdirSync(path.dirname(dest), { recursive: true })
        fs.writeFileSync(dest, Buffer.from(value, 'base64'), { flag: 'wx' })
      }
      root = next
      win.loadFile(file('index.html')).catch(rollback)
    } catch {
      rollback()
    }
  }
  win.once('closed', () => {
    if (loading) {
      clearTimeout(loading.timer)
      clean(loading.previous)
      loading = undefined
    }
    clean(root)
  })
  return {
    file,
    start() {
      const saved = updater.restore()
      if (saved) load(saved)
      else void win.loadFile(file('index.html'))
    },
    handlers: {
      uiReady() {
        if (loading) {
          const { data, raw, previous, timer, rollback } = loading
          try {
            updater.activate(data, raw)
          } catch {
            rollback()
            return
          }
          clearTimeout(timer)
          loading = undefined
          clean(previous)
          if (raw) notice = 'installed'
        }
        const result = { version: updater.version, notice, enabled: !!key }
        notice = undefined
        return result
      },
      checkUpdate() {
        if (installing || loading || !idle()) throw Error('Update unavailable')
        return updater.check()
      },
      cancelUpdate() {
        installing?.abort()
      },
      async installUpdate(version) {
        const info = updater.installer
        if (installing || loading || !info || info.version !== version || !idle()) return false
        installing = new AbortController()
        try {
          const { autoUpdater } = require('electron-updater')
          const { install } = require('./installer.cjs')
          await install(
            autoUpdater,
            info,
            () => !win.isDestroyed() && idle(),
            (percent) => {
              if (!win.isDestroyed()) win.webContents.send('updateProgress', percent)
            },
            app,
            installing.signal,
          )
          return true
        } catch (error) {
          if (installing.signal.aborted) return 'cancelled'
          throw error
        } finally {
          installing = undefined
        }
      },
      applyUpdate() {
        if (installing || loading || !idle()) return false
        const next = updater.take()
        if (!next) return false
        load(next.data, next.raw)
        return true
      },
    },
  }
}
module.exports = { liveUI }
