const { publishedVersion } = require('../package.json')
const base = 'https://0vas.github.io/shadowclick/docs/'
const guides = { en: base, es: base + 'es/' }
const alternatives = { ...guides, 'x-default': base }

function page(html, lang) {
  const url = guides[lang || 'en']
  const es = lang === 'es'
  const title = es
    ? 'ShadowClick | Control remoto de diapositivas desde el celular'
    : 'ShadowClick | Remote slide clicker for group presentations'
  const description = es
    ? 'Avanza diapositivas desde tu celular o computadora. Hasta 15 invitados pueden unirse por QR sin instalar una app. Gratis para macOS, Windows y Linux.'
    : 'Advance slides from a phone or computer. Up to 15 guests can scan a QR code and join without installing an app. Free for macOS, Windows and Linux.'
  const image = base + 'assets/social-' + (lang || 'en') + '.png'
  const alt = es
    ? 'ShadowClick, control de diapositivas desde el celular para macOS, Windows y Linux'
    : 'ShadowClick, a phone remote for presentations on macOS, Windows and Linux'
  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    '<meta name="robots" content="max-image-preview:large" />',
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="ShadowClick" />',
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${es ? 'es_PE' : 'en_US'}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:alt" content="${alt}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:image" content="${image}" />`,
    `<meta name="twitter:image:alt" content="${alt}" />`,
  ]
  if (lang) {
    for (const [code, href] of Object.entries(alternatives))
      tags.push(`<link rel="alternate" hreflang="${code}" href="${href}" />`)
    const app = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      '@id': base + '#app',
      name: 'ShadowClick', url, description, image,
      operatingSystem: ['macOS', 'Windows', 'Linux'],
      applicationCategory: 'BusinessApplication',
      softwareVersion: publishedVersion,
      downloadUrl: url + '#install',
      license: 'https://github.com/0vas/shadowclick/blob/main/LICENSE',
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
    }
    tags.push(`<script type="application/ld+json">${JSON.stringify(app)}</script>`)
    html = html.replace('href="es/index.html"', 'href="es/"').replace('href="../index.html"', 'href="../"')
  }
  return html.replace(/<title>.*?<\/title>/, () => tags.join('\n    '))
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.values(guides).map(url => '  <url><loc>' + url + '</loc></url>').join('\n')}
</urlset>
`
module.exports = { page, sitemap }
