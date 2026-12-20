const path = require('node:path')
const { Provider } = require('electron-updater')

// electron-updater handles SHA-512 verification, platform installation and relaunch.
// Never query an unsigned latest.yml or accept a download URL from the renderer.
function signedFeed(info) {
  return class extends Provider {
    constructor(_options, _engine, runtime) {
      super(runtime)
    }
    async getLatestVersion() {
      return info
    }
    resolveFiles() {
      return info.files.map((file) => ({ url: new URL(file.url), info: file }))
    }
  }
}

async function install(engine, info, idle, report, app, signal) {
  if (!info || !idle()) throw Error('Update unavailable')
  engine.autoDownload = false
  engine.autoInstallOnAppQuit = false
  engine.autoRunAppAfterInstall = true
  engine.allowDowngrade = false
  engine.disableDifferentialDownload = true
  engine.disableWebInstaller = true
  engine.updateConfigPath = path.join(__dirname, 'updater.yml')
  engine.setFeedURL({ provider: 'custom', updateProvider: signedFeed(info) })
  const progress = ({ percent }) => report(Math.min(99, Math.max(0, Math.floor(percent))))
  engine.on('download-progress', progress)
  try {
    const check = await engine.checkForUpdates()
    if (!check?.isUpdateAvailable || check.updateInfo.version !== info.version)
      throw Error('Update unavailable')
    signal?.throwIfAborted()
    const cancel = () => check.cancellationToken?.cancel()
    signal?.addEventListener('abort', cancel, { once: true })
    try {
      await engine.downloadUpdate(check.cancellationToken)
    } finally {
      signal?.removeEventListener('abort', cancel)
    }
    signal?.throwIfAborted()
    if (!idle()) throw Error('Room active')
  } finally {
    engine.off('download-progress', progress)
  }

  report(100)
  // On macOS Squirrel validates the downloaded app asynchronously before quitting.
  await new Promise((resolve, reject) => {
    const cleanup = () => {
      engine.off('error', failed)
      app?.off('will-quit', done)
    }
    const failed = (error) => {
      cleanup()
      reject(error)
    }
    const done = () => {
      cleanup()
      resolve()
    }
    engine.once('error', failed)
    app?.once('will-quit', done)
    try {
      engine.quitAndInstall(true, true)
      if (!app) done()
    } catch (error) {
      failed(error)
    }
  })
}
module.exports = { install }
