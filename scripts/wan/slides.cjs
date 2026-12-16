// A separate, offline desktop app. Only the OS can deliver a click to this window.
const { app, BrowserWindow } = require('electron')
let deck
app.whenReady().then(async () => {
  deck = new BrowserWindow({ width: 800, height: 600, autoHideMenuBar: true })
  const name = app.commandLine.hasSwitch('second-deck') ? 'Luna' : 'Orbit'
  const html = `<!doctype html><title>${name} Slides</title>
    <body style="background:#211539;color:white;display:grid;place-content:center;height:100vh;margin:0">
    <h1>${name} · <span>1</span> / 4</h1>
    <script>const slide=document.querySelector('span')
    window.onclick=e=>{if(e.isTrusted && e.button===0)slide.textContent=String(Number(slide.textContent)+1)}</script>`
  await deck.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
})
