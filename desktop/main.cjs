const {
  app,
  desktopCapturer,
  clipboard,
  shell,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  Menu,
  powerMonitor,
  screen,
  session,
  systemPreferences,
  Tray,
  nativeImage,
} = require('electron')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const { Gate, tabUrl } = require('./policy.cjs')

app.setName('ShadowClick')
const gate = new Gate()
const abortKey = 'CommandOrControl+Shift+X'
const { createNetwork, addresses, parseConnection } = require('./connection.cjs')
const tabs = require('./tabs.cjs').createBridge()
let network

if (!app.isPackaged && process.env.SHADOWCLICK_TEST)
  app.setPath('userData', path.join(app.getPath('temp'), 'sc-' + randomUUID()))
const file = (name) => path.join(__dirname, '../dist', name)
const hardened = {
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
  webviewTag: false,
}
let main, deck, target, native, tray
let locale = 'en',
  theme = 'light',
  paused = false
function refreshTray() {
  if (!tray) return
  const es = locale === 'es'
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: es ? 'Mostrar ShadowClick' : 'Show ShadowClick', click: () => main.show() },
      { label: es ? 'Finalizar sesión' : 'End session', click: () => stop(true) },
    ]),
  )
  tray.setToolTip(
    'ShadowClick · ' +
      (paused ? (es ? 'En pausa' : 'Paused') : es ? 'Recibiendo clics' : 'Receiving clicks'),
  )
}
function refreshPractice() {
  if (deck && !deck.isDestroyed() && target?.scope === 'tab' && !target.url)
    deck.webContents.send('appearance', locale, theme)
}
function restrict(s) {
  s.setPermissionRequestHandler((_wc, _permission, callback) => callback(false))
  s.setPermissionCheckHandler(() => false)
  s.on('will-download', (event) => event.preventDefault())
}

function stop(notify = false, keepTabs = false) {
  gate.stop()
  network?.stop()
  if (!keepTabs) tabs.close()
  globalShortcut.unregisterAll()
  native?.dispose()
  const presentation = deck
  native = target = deck = null
  if (presentation && !presentation.isDestroyed()) presentation.destroy()
  tray?.destroy()
  tray = null
  if (notify && main && !main.isDestroyed()) {
    main.webContents.send('stopped')
    main.show()
  }
}

function permissions() {
  const mac = process.platform === 'darwin'
  return {
    screen: mac ? systemPreferences.getMediaAccessStatus('screen') === 'granted' : true,
    accessibility: !mac || systemPreferences.isTrustedAccessibilityClient(false),
    wayland:
      process.platform === 'linux' &&
      (process.env.XDG_SESSION_TYPE === 'wayland' || !process.env.DISPLAY),
    addresses: addresses(),
  }
}
function requestPermissions() {
  if (process.platform === 'darwin') {
    if (!permissions().accessibility) systemPreferences.isTrustedAccessibilityClient(true)
    if (!permissions().screen) {
      const cg = require('koffi').load(
        '/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics',
      )
      cg.func('bool CGRequestScreenCaptureAccess()')()
    }
  }
  return permissions()
}
const { mergeWindows, otherSpaces } = require('./spaces.cjs')
async function sources(scope, verify = false) {
  if (scope === 'tab') return tabs.list()
  if (!['app', 'desktop'].includes(scope) || !permissions().screen || permissions().wayland)
    return []
  const type = scope === 'app' ? 'window' : 'screen'
  const own = new Set(
    BrowserWindow.getAllWindows().map((win) => win.getMediaSourceId().split(':')[1]),
  )
  const includeSpaces =
    process.platform === 'darwin' &&
    type === 'window' &&
    (app.isPackaged || !process.env.SHADOWCLICK_TEST)
  const extra = includeSpaces ? otherSpaces(app.isPackaged, verify) : []
  const list = await desktopCapturer.getSources({
    types: [type],
    thumbnailSize: verify ? { width: 0, height: 0 } : { width: 360, height: 204 },
    fetchWindowIcons: false,
  })
  const visible = list
    .filter((source) => type !== 'window' || !own.has(source.id.split(':')[1]))
    .map((source) => ({
      id: source.id,
      name: source.name,
      displayId: source.display_id,
      image: verify || source.thumbnail.isEmpty() ? '' : source.thumbnail.toDataURL(),
    }))
  return includeSpaces ? mergeWindows(visible, await extra, own) : visible
}

async function prepare(choice) {
  const browser = choice?.scope === 'tab' && choice?.id?.startsWith('tab:')
  stop(false, browser)
  if (!['tab', 'app', 'desktop'].includes(choice?.scope)) return 'Elige un destino.'
  if (browser) {
    if (!tabs.list().some((t) => t.id === choice.id))
      return 'La pestaña ya no está disponible. Vuelve a enlazarla.'
    tabs.keep(choice.id)
    target = { scope: 'browser', id: choice.id }
  } else if (choice.scope === 'tab') {
    const url = tabUrl(choice.url)
    if (!choice.practice && !url)
      return 'Selecciona una pestaña, un enlace HTTPS o la presentación de práctica.'
    target = { scope: 'tab', url: choice.practice ? null : url }
  } else {
    const access = permissions()
    if (access.wayland) return 'Este modo requiere X11. Puedes usar Pestaña en Wayland.'
    if (!access.screen || !access.accessibility) {
      const missing = [
        !access.screen && 'Grabación de pantalla',
        !access.accessibility && 'Accesibilidad',
      ].filter(Boolean)
      return 'Autoriza ' + missing.join(' y ') + ' en Permisos.'
    }
    const selected = (await sources(choice.scope, true)).find((s) => s.id === choice.id)
    if (!selected) return 'El destino ya no está disponible. Actualiza la lista.'
    if (choice.scope === 'desktop' && !selected.displayId)
      return 'No pudimos identificar este monitor de forma segura.'
    try {
      native = require('./native.cjs').createTarget(
        { ...selected, scope: choice.scope },
        () => screen.getCursorScreenPoint(),
        (p) => String(screen.getDisplayNearestPoint(p).id),
      )
      target = { scope: choice.scope }
    } catch {
      return 'No se pudo vincular la ventana. Comprueba los permisos del sistema.'
    }
  }
  return ''
}

async function openDeck(url) {
  const partition = 'slides-' + randomUUID()
  restrict(session.fromPartition(partition))
  const win = (deck = new BrowserWindow({
    width: 1120,
    height: 720,
    autoHideMenuBar: true,
    webPreferences: {
      ...hardened,
      partition,
      disableDialogs: true,
      ...(!url && { preload: path.join(__dirname, 'practice.cjs') }),
    },
  }))
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  const allowed = (location) =>
    url && tabUrl(location) && new URL(location).origin === new URL(url).origin
  for (const event of ['will-navigate', 'will-redirect']) {
    win.webContents.on(event, (e, location) => {
      if (!allowed(location)) e.preventDefault()
    })
  }
  win.webContents.on('render-process-gone', () => {
    if (win === deck) stop(true)
  })
  win.on('closed', () => {
    if (win === deck) stop(true)
  })
  try {
    if (url) await win.loadURL(url)
    else {
      await win.loadFile(file('practice.html'))
      refreshPractice()
    }
    return win === deck && !win.isDestroyed()
  } catch {
    if (win === deck) deck = null
    if (!win.isDestroyed()) win.destroy()
    return false
  }
}

async function start() {
  if (!target) return 'Selecciona de nuevo el destino.'
  if (
    !globalShortcut.isRegistered(abortKey) &&
    !globalShortcut.register(abortKey, () => stop(true)) &&
    target.scope !== 'tab'
  )
    return 'El atajo de emergencia no está disponible. Libéralo o usa Pestaña.'
  const selected = target
  if (target.scope === 'tab' && !deck && !(await openDeck(target.url)))
    return 'No pudimos abrir la presentación. Revisa el enlace y los permisos de acceso.'
  if (selected !== target) return 'La sesión se cerró.'
  if (!tray) {
    const image = nativeImage.createFromPath(file('tray.png')).resize({ width: 18, height: 18 })
    tray = new Tray(image)
  }
  paused = false
  refreshTray()
  gate.enable(target.online)
  deck?.show()
  return ''
}

async function click(ticket) {
  if (!gate.accept(ticket) || !target) return 'turn'
  if (target.scope === 'browser') return (await tabs.click(target.id)) ? true : 'browser'
  if (target.scope !== 'tab') {
    if (BrowserWindow.getFocusedWindow()) return 'focus'
    try {
      if (native?.click()) return true
      const access = permissions()
      if (!access.screen || !access.accessibility) return 'access'
      return target.scope === 'app' ? 'window' : 'display'
    } catch {
      stop(true)
      return 'access'
    }
  }
  if (!deck?.isFocused() || !deck.isVisible() || deck.webContents.isLoadingMainFrame())
    return 'focus'
  const { width, height } = deck.getContentBounds()
  const event = {
    x: Math.floor(width / 2),
    y: Math.floor(height / 2),
    button: 'left',
    clickCount: 1,
  }
  for (const type of ['mouseDown', 'mouseUp']) deck.webContents.sendInputEvent({ ...event, type })
  return true
}

let pendingInvite
function receiveInvitation(url) {
  if (!parseConnection(url)) return
  pendingInvite = url
  if (main && !main.isDestroyed()) {
    if (main.isMinimized()) main.restore()
    main.show()
    main.webContents.send('invitation')
  }
}
app.on('open-url', (event, url) => {
  event.preventDefault()
  receiveInvitation(url)
})
if (app.isPackaged && process.platform !== 'darwin') {
  if (!app.requestSingleInstanceLock()) app.quit()
  else {
    app.setAsDefaultProtocolClient('shadowclick')
    app.on('second-instance', (_, args) => receiveInvitation(args.find(parseConnection)))
  }
}
receiveInvitation(process.argv.find(parseConnection))

app.whenReady().then(() => {
  restrict(session.defaultSession)
  network = createNetwork(
    app,
    session.defaultSession,
    () => stop(true),
    (packet) => {
      if (main && !main.isDestroyed()) main.webContents.send('packet', packet)
    },
  )
  const mac = process.platform === 'darwin'
  main = new BrowserWindow({
    title: 'ShadowClick',
    width: 328,
    height: 464,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    frame: mac,
    backgroundColor: '#faf3e9',
    autoHideMenuBar: true,
    icon: file('tray.png'),
    ...(mac && { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 13, y: 13 } }),
    webPreferences: {
      ...hardened,
      additionalArguments: [
        '--sc-locale=' +
          (app.commandLine.getSwitchValue('shadowclick-language') ||
            app.getPreferredSystemLanguages()[0] ||
            app.getLocale()),
      ],
      backgroundThrottling: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  })
  if (mac) {
    const subscription = systemPreferences.subscribeWorkspaceNotification(
      'NSWorkspaceActiveSpaceDidChangeNotification',
      () => {
        if (main && !main.isDestroyed()) main.webContents.send('spaceChanged')
      },
    )
    main.once('closed', () => systemPreferences.unsubscribeWorkspaceNotification(subscription))
  }
  main.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  main.webContents.on('will-navigate', (event) => event.preventDefault())
  main.webContents.on('did-start-loading', () => stop())
  main.webContents.on('render-process-gone', () => stop())
  main.on('closed', () => {
    stop()
    app.quit()
  })
  for (const action of ['lock-screen', 'suspend']) powerMonitor.on(action, () => stop(true))
  const handlers = {
    takeInvite: () => {
      const value = pendingInvite
      pendingInvite = undefined
      return value
    },
    permissions,
    requestPermissions,
    restart: () => {
      if (!mac || target) throw Error('Cierra la sala antes de reiniciar')
      app.relaunch({ args: app.isPackaged ? [] : [app.getAppPath()] })
      app.quit()
    },
    openSettings: (kind) => {
      if (mac)
        return shell.openExternal(
          'x-apple.systempreferences:com.apple.preference.security?Privacy_' +
            (kind === 'screen' ? 'ScreenCapture' : 'Accessibility'),
        )
    },
    sources,
    pair: async () => {
      const ticket = await tabs.listen()
      await clipboard.writeText(ticket)
    },
    extension: () =>
      shell.openPath(
        app.isPackaged
          ? path.join(process.resourcesPath, 'extension')
          : path.join(__dirname, '../extension'),
      ),
    appearance: (language, mode) => {
      locale = language === 'es' ? 'es' : 'en'
      theme = mode === 'dark' ? 'dark' : 'light'
      refreshTray()
      refreshPractice()
    },
    shareWhatsApp: async () => {
      const link = target?.invitation
      if (!link || !parseConnection(link)) throw Error('Invalid room')
      try {
        await shell.openExternal('whatsapp://send?text=' + encodeURIComponent(link))
        return 'native'
      } catch {
        // Keep the room key out of browser URLs, history and HTTP requests.
        if (target?.invitation !== link) throw Error('Room closed')
        await clipboard.writeText(link)
        await shell.openExternal('https://web.whatsapp.com/')
        return 'web'
      }
    },
    openRoom: async (host, key) => {
      if (!target) throw Error('Elige un destino')
      target.online = host === 'internet'
      const selected = target
      const room = await network.open(host, key)
      if (selected === target) selected.invitation = room.invitation
      return room
    },
    sendPacket: (id, data) => network.send(id, data),
    dial: (invite) => network.dial(invite),
    joinRoom: (invitation) => network.join(invitation),
    copy: (invitation) => {
      if (!parseConnection(invitation)) throw Error('Invitación no válida')
      return clipboard.writeText(invitation)
    },
    pin: (enabled) => {
      if (mac)
        main.setVisibleOnAllWorkspaces(enabled === true, {
          visibleOnFullScreen: enabled === true,
          skipTransformProcessType: true,
        })
      main.setAlwaysOnTop(enabled === true)
      return main.isAlwaysOnTop()
    },
    minimize: () => main.minimize(),
    close: () => main.close(),
    prepare,
    start,
    click,
    ticket: () => gate.issue(),
    pause: () => {
      gate.stop()
      paused = true
      refreshTray()
    },
    cancelOpen: () => stop(false, true),
    stop: () => stop(),
    present: () => deck?.show(),
  }
  for (const [name, handler] of Object.entries(handlers)) {
    ipcMain.handle(name, (event, ...args) => {
      if (event.sender !== main.webContents || event.senderFrame !== main.webContents.mainFrame)
        throw new Error('Origen inválido')
      return handler(...args)
    })
  }
  main.loadFile(file('index.html'))
})
app.on('will-quit', () => {
  network?.stop()
  tabs.close()
  globalShortcut.unregisterAll()
})
