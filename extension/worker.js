const links = new Map()
function drop(tabId) {
  links.get(tabId)?.close()
  links.delete(tabId)
}
chrome.tabs.onRemoved.addListener(drop)
chrome.tabs.onUpdated.addListener(async (tabId, change) => {
  const ws = links.get(tabId)
  if (!ws || (change.status !== 'complete' && !change.url)) return
  try {
    const [current] = await chrome.scripting.executeScript({ target: { tabId }, func: () => true })
    if (current?.documentId === ws.documentId) return
  } catch {}
  if (links.get(tabId) === ws) drop(tabId)
})
chrome.runtime.onMessage.addListener(({ key, tabId }, sender, reply) => {
  if (sender.id !== chrome.runtime.id || sender.url !== chrome.runtime.getURL('popup.html')) return
  pair(key, tabId).then(reply, () =>
    reply('No se pudo enlazar. Revisa la clave y abre la presentación en una página HTTPS.'),
  )
  return true
})
async function pair(key, tabId) {
  const pair = /^(\d{1,5})-([a-f0-9]{32})$/.exec(key)
  if (!pair || Number(pair[1]) < 1024) throw Error()
  const tab = await chrome.tabs.get(tabId)
  if (!tab.active || !tab.url?.startsWith('https://')) throw Error()
  const [{ documentId }] = await chrome.scripting.executeScript({ target: { tabId }, func: () => true })
  const image = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 42 })
  const current = await chrome.tabs.get(tabId)
  if (!current.active || current.url !== tab.url || current.windowId !== tab.windowId) throw Error()
  drop(tabId)
  return new Promise((resolve, reject) => {
    const ws = new WebSocket('ws://127.0.0.1:' + pair[1] + '/' + pair[2])
    const timeout = setTimeout(() => {
      ws.close()
      reject()
    }, 3500)
    ws.onopen = () => ws.send(JSON.stringify({ title: tab.title || 'Pestaña', image }))
    ws.onclose = () => {
      clearTimeout(timeout)
      if (links.get(tabId) === ws) links.delete(tabId)
      reject()
    }
    ws.onmessage = async ({ data }) => {
      const msg = JSON.parse(data)
      if (msg.type === 'ready') {
        clearTimeout(timeout)
        ws.documentId = documentId
        links.set(tabId, ws)
        resolve('Enlazada. Selecciona la miniatura en ShadowClick.')
        return
      }
      if (msg.type !== 'click' || links.get(tabId) !== ws) return
      let ok = false
      try {
        const active = await chrome.tabs.get(tabId)
        if (active.active && new URL(active.url).origin === new URL(tab.url).origin) {
          const [answer] = await chrome.scripting.executeScript({
            target: { tabId, documentIds: [documentId] },
            args: [msg.expires],
            func: (expires) => {
              if (!document.hasFocus() || document.hidden || Date.now() > expires) return false
              const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2)
              if (!el || el.closest('iframe,input,textarea,select,[contenteditable=true]')) return false
              el.dispatchEvent(
                new MouseEvent('click', {
                  view: window,
                  clientX: innerWidth / 2,
                  clientY: innerHeight / 2,
                  button: 0,
                  detail: 1,
                  bubbles: true,
                  cancelable: true,
                  composed: true,
                }),
              )
              return true
            },
          })
          ok = answer.result === true
        }
      } catch {}
      if (ws.readyState === 1) ws.send(JSON.stringify({ id: msg.id, ok }))
    }
  })
}
