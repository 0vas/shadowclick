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
const { Gate } = require('./policy.cjs')

app.setName('ShadowClick')
const gate = new Gate()
const abortKey = 'CommandOrControl+Shift+X'
const { createNetwork, addresses, parseConnection } = require('./connection.cjs')
// Explicit smoke-test launches use only the bundled local fixture instead of capturing private windows.
const testDeck = app.commandLine.hasSwitch('shadowclick-test-deck')
let network

if (!app.isPackaged && process.env.SHADOWCLICK_TEST)
  app.setPath('userData', path.join(app.getPath('temp'), 'sc-' + randomUUID()))
let file = (name) => path.join(__dirname, '../dist', name)
let joining = false
const hardened = {
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
  webviewTag: false,
}
let main, deck, target, native, tray, room
const regularSize = { width: 328, height: 464 }
const compactSize = { width: 292, height: 54 }
let compact = false
function resizeRemote(value) {
  if (main.isDestroyed() || compact === value) return
  compact = value
  const current = main.getBounds()
  const { width, height } = value ? compactSize : regularSize
  const area = screen.getDisplayMatching(current).workArea
  if (process.platform === 'darwin') main.setWindowButtonVisibility(!value)
  main.setBounds({
    x: Math.max(area.x, Math.min(current.x, area.x + area.width - width)),
    y: Math.max(area.y, Math.min(current.y, area.y + area.height - height)),
    width,
    height,
  })
}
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
  if (deck && !deck.isDestroyed() && target?.fixture)
    deck.webContents.send('appearance', locale, theme)
}
function restrict(s) {
  s.setPermissionRequestHandler((_wc, _permission, callback) => callback(false))
  s.setPermissionCheckHandler(() => false)
  s.on('will-download', (event) => event.preventDefault())
}

function stop(notify = false, reason = 'manual') {
  gate.stop()
  joining = false
  room = null
  if (compact) resizeRemote(false)
  network?.stop()
  globalShortcut.unregisterAll()
  native?.dispose()
  const presentation = deck
  native = target = deck = null
  if (presentation && !presentation.isDestroyed()) presentation.destroy()
  tray?.destroy()
  tray = null
  if (notify && main && !main.isDestroyed()) {
    main.webContents.send('stopped', reason)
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
  if (testDeck && scope === 'app')
    return [
      {
        id: 'fixture',
        name: locale === 'es' ? 'Presentación de práctica' : 'Practice deck',
        image: nativeImage.createFromPath(file('tray.png')).toDataURL(),
      },
    ]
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
  const current = room
  if (!['app', 'desktop'].includes(choice?.scope)) return 'Elige un destino.'
  if (gate.enabled) return 'Pausa la presentación para cambiar el destino.'
  let replacement
  if (testDeck && choice.scope === 'app' && choice.id === 'fixture') {
    if (!current?.invitation) return 'La sesión se cerró.'
    target = { scope: 'app', fixture: true }
  } else {
    const access = permissions()
    if (access.wayland) return 'Para presentar en Linux inicia una sesión X11.'
    if (!access.screen || !access.accessibility) {
      const missing = [
        !access.screen && 'Grabación de pantalla',
        !access.accessibility && 'Accesibilidad',
      ].filter(Boolean)
      return 'Autoriza ' + missing.join(' y ') + ' en Permisos.'
    }
    if (!current?.invitation) return 'La sesión se cerró.'
    const selected = (await sources(choice.scope, true)).find((s) => s.id === choice.id)
    if (current !== room || gate.enabled) return 'La sesión se cerró.'
    if (!selected) return 'El destino ya no está disponible. Actualiza la lista.'
    if (choice.scope === 'desktop' && !selected.displayId)
      return 'No pudimos identificar este monitor de forma segura.'
    try {
      replacement = require('./native.cjs').createTarget(
        { ...selected, scope: choice.scope },
        () => screen.getCursorScreenPoint(),
        (p) => String(screen.getDisplayNearestPoint(p).id),
      )
      target = { scope: choice.scope }
      if (deck) {
        const previous = deck
        deck = null
        previous.destroy()
      }
    } catch {
      return 'No se pudo vincular la ventana. Comprueba los permisos del sistema.'
    }
  }
  native?.dispose()
  native = replacement
  return ''
}

async function openDeck() {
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
      preload: path.join(__dirname, 'practice.cjs'),
    },
  }))
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  for (const name of ['will-navigate', 'will-redirect'])
    win.webContents.on(name, (e) => e.preventDefault())
  win.webContents.on('render-process-gone', () => {
    if (win === deck) stop(true)
  })
  win.on('closed', () => {
    if (win === deck) stop(true)
  })
  try {
    await win.loadFile(file('practice.html'))
    refreshPractice()
    return win === deck && !win.isDestroyed()
  } catch {
    if (win === deck) deck = null
    if (!win.isDestroyed()) win.destroy()
    return false
  }
}

async function start() {
  if (!room?.invitation || !target) return 'Selecciona de nuevo el destino.'
  if (
    !globalShortcut.isRegistered(abortKey) &&
    !globalShortcut.register(abortKey, () => stop(true)) &&
    !target.fixture
  )
    return 'El atajo de emergencia no está disponible. Libéralo.'
  const selected = target
  if (target.fixture && !deck && !(await openDeck()))
    return 'No pudimos abrir la presentación. Revisa el enlace y los permisos de acceso.'
  if (!room?.invitation || selected !== target) return 'La sesión se cerró.'
  if (!tray) {
    const image = nativeImage.createFromPath(file('tray.png')).resize({ width: 18, height: 18 })
    tray = new Tray(image)
  }
  paused = false
  refreshTray()
  gate.enable(room.online)
  deck?.show()
  return ''
}

async function click(ticket, back) {
  if (!gate.accept(ticket) || !target) return 'turn'
  if (!target.fixture) {
    if (BrowserWindow.getFocusedWindow()) return 'focus'
    try {
      if (native?.click(back === true)) return true
      const access = permissions()
      if (!access.screen || !access.accessibility) return 'access'
      return target.scope === 'app' ? 'window' : 'display'
    } catch {
      stop(true, 'access')
      return 'access'
    }
  }
  if (!deck?.isFocused() || !deck.isVisible() || deck.webContents.isLoadingMainFrame())
    return 'focus'
  if (back === true) {
    for (const type of ['keyDown', 'keyUp'])
      deck.webContents.sendInputEvent({ type, keyCode: 'Left' })
    return true
  }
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
    () => stop(true, room?.online ? 'tunnel' : 'connection'),
    (packet) => {
      if (packet.Type === 'reconnecting' && room?.online) {
        gate.stop()
        paused = true
        refreshTray()
        room.invitation = null
      }
      if (packet.Type === 'invitation' && room?.online) room.invitation = packet.Data
      if (main && !main.isDestroyed()) main.webContents.send('packet', packet)
    },
  )
  const mac = process.platform === 'darwin'
  main = new BrowserWindow({
    title: 'ShadowClick',
    ...regularSize,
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
  for (const action of ['lock-screen', 'suspend']) powerMonitor.on(action, () => stop(true, action))
  const ui = require('./live-ui.cjs').liveUI(app, main, () => !room && !joining && !pendingInvite)
  file = ui.file
  const handlers = {
    ...ui.handlers,
    takeInvite: () => {
      const value = pendingInvite
      pendingInvite = undefined
      return value
    },
    permissions,
    requestPermissions,
    restart: () => {
      if (!mac || room) throw Error('Cierra la sala antes de reiniciar')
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
    appearance: (language, mode) => {
      locale = language === 'es' ? 'es' : 'en'
      theme = mode === 'dark' ? 'dark' : 'light'
      refreshTray()
      refreshPractice()
    },
    openWebsite: () =>
      shell.openExternal(
        locale === 'es'
          ? 'https://0vas.github.io/shadowclick/docs/es/'
          : 'https://0vas.github.io/shadowclick/docs/',
      ),
    shareEmail: async () => {
      const link = room?.invitation
      if (!link || !parseConnection(link)) throw Error('Invalid room')
      const subject = locale === 'es' ? 'Invitación a ShadowClick' : 'ShadowClick invitation'
      const intro = locale === 'es' ? 'Únete a mi sala de ShadowClick' : 'Join my ShadowClick room'
      const body = intro + '\r\n\r\n' + link
      await shell.openExternal(
        'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body),
      )
    },
    shareWhatsApp: async () => {
      const link = room?.invitation
      if (!link || !parseConnection(link)) throw Error('Invalid room')
      try {
        await shell.openExternal('whatsapp://send?text=' + encodeURIComponent(link))
        return 'native'
      } catch {
        // Keep the room key out of browser URLs, history and HTTP requests.
        if (room?.invitation !== link) throw Error('Room closed')
        await clipboard.writeText(link)
        await shell.openExternal('https://web.whatsapp.com/')
        return 'web'
      }
    },
    openRoom: async (host, key) => {
      stop()
      const current = (room = { online: host === 'internet' })
      try {
        const connection = await network.open(host, key)
        if (current !== room) throw Error('Sala cancelada')
        current.invitation = connection.invitation
        return connection
      } catch (error) {
        if (room === current) stop()
        throw error
      }
    },
    sendPacket: (id, data) => network.send(id, data),
    dial: (invite) => {
      joining = true
      return network.dial(invite)
    },
    joinRoom: (invitation) => {
      joining = true
      return network.join(invitation)
    },
    copy: (invitation) => {
      if (invitation !== room?.invitation || !parseConnection(invitation))
        throw Error('Invitación no válida')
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
    compact: (value) => resizeRemote(value === true),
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
    cancelOpen: () => stop(),
    stop: () => stop(),
  }
  for (const [name, handler] of Object.entries(handlers)) {
    ipcMain.handle(name, (event, ...args) => {
      if (event.sender !== main.webContents || event.senderFrame !== main.webContents.mainFrame)
        throw new Error('Origen inválido')
      return handler(...args)
    })
  }
  ui.start()
})
app.on('will-quit', () => {
  network?.stop()
  globalShortcut.unregisterAll()
})
