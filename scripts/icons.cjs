const fs = require('node:fs')
const { Resvg } = require('@resvg/resvg-js')
const svg = fs.readFileSync('public/mark.svg')
for (const [file, width] of [
  ['build/icon.png', 1024],
  ['public/tray.png', 64],
]) {
  const icon = new Resvg(svg, { fitTo: { mode: 'width', value: width } })
  fs.writeFileSync(file, icon.render().asPng())
}
