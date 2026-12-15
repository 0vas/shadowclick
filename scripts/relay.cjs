const { execFileSync } = require('node:child_process')
const platform =
  process.env.GOOS || { win32: 'windows', linux: 'linux', darwin: 'darwin' }[process.platform]
const arch = process.env.GOARCH || { x64: 'amd64', arm64: 'arm64' }[process.arch]
execFileSync(
  'go',
  [
    'build',
    '-trimpath',
    '-ldflags=-s -w',
    '-o',
    require('node:path').resolve(process.argv[2] || 'build', 'shadow-relay') +
      (platform === 'windows' ? '.exe' : ''),
    '.',
  ],
  {
    cwd: 'relay',
    env: { ...process.env, GOOS: platform, GOARCH: arch, CGO_ENABLED: '0' },
    stdio: 'inherit',
  },
)
