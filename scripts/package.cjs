const { build } = require('electron-builder')
const fs = require('node:fs/promises')
const path = require('node:path')
const os = require('node:os')

async function packageDesktop() {
  // Finder metadata in synced folders can invalidate an app during codesign.
  // Sign on a local volume, then copy only the finished installers.
  const staging = await fs.mkdtemp(path.join(os.tmpdir(), 'shadowclick-'))
  try {
    const files = await build({
      publish: 'never',
      config: {
        directories: { output: staging },
        afterSign: async ({ appOutDir, electronPlatformName }) => {
          if (electronPlatformName === 'darwin') {
            const app = path.join(appOutDir, 'ShadowClick.app')
            // Keep a standard Electron ad hoc development build for testing on a
            // second Mac that doesn't have this machine's local identity.
            if (process.env.SHADOWCLICK_MAC_TEST_ZIP === '1') {
              const zip = path.join(
                staging,
                'ShadowClick-' +
                  require('../package.json').version +
                  '-mac-test-' +
                  process.arch +
                  '.zip',
              )
              require('node:child_process').execFileSync('/usr/bin/ditto', [
                '-c',
                '-k',
                '--keepParent',
                app,
                zip,
              ])
              await fs.mkdir('release', { recursive: true })
              await fs.copyFile(zip, path.join('release', path.basename(zip)))
            }
            require('./mac-local.cjs').signLocal(app)
          }
        },
      },
    })
    await fs.mkdir('release', { recursive: true })
    for (const file of files) {
      const output = path.join('release', path.basename(file))
      await fs.copyFile(file, output)
      console.log(output)
    }
  } finally {
    await fs.rm(staging, { recursive: true, force: true })
  }
}
packageDesktop().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
