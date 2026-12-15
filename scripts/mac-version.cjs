const { version } = require('../package.json')
const lock = require('../package-lock.json')
function versionFromTag(tag, expected, locked) {
  if (
    !/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag) ||
    tag !== 'v' + expected ||
    expected !== locked
  )
    throw new Error('La etiqueta, package.json y package-lock.json deben tener la misma versión')
  return expected
}
if (require.main === module)
  console.log(versionFromTag(process.argv[2], version, lock.packages[''].version))
module.exports = { versionFromTag }
