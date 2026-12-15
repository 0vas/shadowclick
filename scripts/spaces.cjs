const { execFileSync } = require('node:child_process')
if (process.platform === 'darwin') {
  execFileSync(
    'xcrun',
    [
      'swiftc',
      '-parse-as-library',
      '-O',
      '-target',
      ((process.argv[2] || process.arch) === 'x64' ? 'x86_64' : 'arm64') + '-apple-macos13.0',
      'native/Spaces.swift',
      '-o',
      require('node:path').join(process.argv[3] || 'build', 'shadow-spaces'),
    ],
    { stdio: 'inherit' },
  )
}
