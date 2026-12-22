// Regenerate the two link previews with the guide's own typography and artwork.
const { chromium } = require('@playwright/test')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')

async function render() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_TEST })
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
    await page.goto(pathToFileURL(resolve('docs/index.html')).href)
    for (const lang of ['en', 'es']) {
      const es = lang === 'es'
      await page.setContent(`<meta charset="utf-8"><style>
        @font-face{font-family:Anton;src:url(assets/anton.woff2)}
        @font-face{font-family:Archivo;src:url(assets/archivo.woff2);font-weight:100 900}
        body{margin:0;background:#6022d3;color:#fff5e5;font:600 32px Archivo;overflow:hidden}
        .sun{position:absolute;width:526px;height:526px;top:52px;right:44px;background:#ffc8b8;border-radius:50%;outline:2px solid #ffe3dc80;outline-offset:13px}
        img{position:absolute;width:855px;right:-188px;bottom:0}
        main{position:absolute;left:65px;top:60px}
        small{font-size:22px;letter-spacing:3px;font-weight:700}
        h1{font:161px/.99 Anton;margin:42px 0 36px;letter-spacing:-5px}
        span{color:#ebd5ff}
      </style><div class="sun"></div><img alt="" src="assets/ninja.svg">
      <main><small>macOS &nbsp; / &nbsp; WINDOWS &nbsp; / &nbsp; LINUX</small>
      <h1>SHADOW<br>CLICK</h1><span>${es?'Controla las diapositivas<br>desde tu celular.':'Control the slides<br>from your phone.'}</span></main>`)
      await page.evaluate(() => document.fonts.ready)
      await page.locator('img').evaluate(img => img.decode())
      await page.screenshot({ path: 'docs/assets/social-' + lang + '.png' })
    }
  } finally {
    await browser.close()
  }
}
render().catch(err => { console.error(err); process.exitCode = 1 })
