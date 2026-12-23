// All coordinates come from the local pointer. No network data enters the FFI.
const ffi = require('koffi')
const { macWindowMatches } = require('./selection.cjs')

function darwin() {
  const ax = ffi.load(
    '/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices',
  )
  const cf = ffi.load('/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation')
  const release = cf.func('void CFRelease(void *)')
  const equal = cf.func('bool CFEqual(void *, void *)')
  const str = cf.func('void *CFStringCreateWithCString(void *, const char *, uint32_t)')
  const system = ax.func('void *AXUIElementCreateSystemWide()')()
  const at = ax.func('int AXUIElementCopyElementAtPosition(void *, float, float, _Out_ void **)')
  const attr = ax.func('int AXUIElementCopyAttributeValue(void *, void *, _Out_ void **)')
  const getPid = ax.func('int AXUIElementGetPid(void *, _Out_ int *)')
  const point = ffi.struct({ x: 'double', y: 'double' })
  const mouse = ax.func('CGEventCreateMouseEvent', 'void *', [
    'void *',
    'uint32_t',
    point,
    'uint32_t',
  ])
  const keyboard = ax.func('void *CGEventCreateKeyboardEvent(void *, uint16_t, bool)')
  const post = ax.func('void CGEventPost(uint32_t, void *)')
  const flags = ax.func('uint64_t CGEventSourceFlagsState(int)')
  const list = ax.func('void *CGWindowListCopyWindowInfo(uint32_t, uint32_t)')
  const count = cf.func('long CFArrayGetCount(void *)')
  const item = cf.func('void *CFArrayGetValueAtIndex(void *, long)')
  const field = cf.func('void *CFDictionaryGetValue(void *,void *)')
  const number = cf.func('bool CFNumberGetValue(void *,int,_Out_ int *)')
  // Ask AppKit where mouseDown would go. Bounding rectangles include
  // click-through layers from the Dock and Notification Center.
  const objc = ffi.load('/usr/lib/libobjc.A.dylib')
  const nsWindow = objc.func('void *objc_getClass(const char *)')('NSWindow')
  const selector = objc.func('void *sel_registerName(const char *)')(
    'windowNumberAtPoint:belowWindowWithWindowNumber:',
  )
  const hit = objc.func('objc_msgSend', 'intptr_t', ['void *', 'void *', point, 'intptr_t'])
  const hitTest = (p) => Number(hit(nsWindow, selector, p, 0))
  const { screen } = require('electron')
  const keys = Object.fromEntries(
    ['kCGWindowOwnerPID', 'AXWindow', 'AXFocusedApplication', 'AXFocusedWindow'].map((key) => [
      key,
      str(null, key, 0x08000100),
    ]),
  )
  function value(element, key) {
    const result = [null]
    if (element && attr(element, keys[key], result) === 0) return result[0]
  }
  function ownerOf(id) {
    const windows = list(8, id) // kCGWindowListOptionIncludingWindow
    if (!windows) return null
    try {
      if (count(windows) !== 1) return null
      const owner = [0]
      const pid = field(item(windows, 0), keys.kCGWindowOwnerPID)
      return pid && number(pid, 3, owner) ? owner[0] : null
    } finally {
      release(windows)
    }
  }
  return {
    current({ x, y }) {
      const element = [null],
        pid = [0]
      if (at(system, x, y, element) !== 0 || !element[0]) return null
      const window = value(element[0], 'AXWindow')
      release(element[0])
      if (!window) return null
      const app = value(system, 'AXFocusedApplication')
      const active = value(app, 'AXFocusedWindow')
      const ok =
        active && equal(window, active) && getPid(window, pid) === 0 && pid[0] !== process.pid
      if (app) release(app)
      if (active) release(active)
      if (ok) return window
      release(window)
      return null
    },
    matches(element, selected, position) {
      const pid = [0]
      if (getPid(element, pid) !== 0) return false
      const height = screen.getPrimaryDisplay().bounds.height
      return macWindowMatches(selected, pid[0], position, height, hitTest, ownerOf)
    },
    release,
    click(position, back) {
      if (Number(flags(0)) & 0x1e0000) return false
      const down = back ? keyboard(null, 123, true) : mouse(null, 1, position, 0),
        up = back ? keyboard(null, 123, false) : mouse(null, 2, position, 0)
      if (down && up) {
        post(0, down)
        post(0, up)
      }
      if (down) release(down)
      if (up) release(up)
      return Boolean(down && up)
    },
  }
}

function win32() {
  const lib = ffi.load('user32.dll')
  const point = ffi.struct({ x: 'int32_t', y: 'int32_t' })
  const getPoint = lib.func('GetCursorPos', 'int', [ffi.out(ffi.pointer(point))])
  const hit = lib.func('WindowFromPoint', 'void *', [point])
  const root = lib.func('void *GetAncestor(void *, uint32_t)')
  const active = lib.func('void *GetForegroundWindow()')
  const pid = lib.func('uint32_t GetWindowThreadProcessId(void *, _Out_ uint32_t *)')
  const key = lib.func('int16_t GetAsyncKeyState(int)')
  const keyboard = lib.func('void keybd_event(uint8_t, uint8_t, uint32_t, uintptr_t)')
  const mouse = lib.func('void mouse_event(uint32_t, uint32_t, uint32_t, uint32_t, uintptr_t)')
  return {
    current() {
      const position = {},
        owner = [0]
      if (!getPoint(position)) return null
      const handle = root(hit(position), 2)
      if (!handle || handle !== active() || !pid(handle, owner) || owner[0] === process.pid)
        return null
      return Number(ffi.address(handle))
    },
    matches: (current, id) => current === id,
    click(_position, back) {
      if ([1, 2, 4, 16, 17, 18, 91, 92].some((code) => key(code) < 0)) return false
      if (back) {
        keyboard(0x25, 0, 1, 0)
        keyboard(0x25, 0, 3, 0)
        return true
      }
      mouse(6, 0, 0, 0, 0)
      return true
    },
  }
}

function linux() {
  const x = ffi.load('libX11.so.6')
  const test = ffi.load('libXtst.so.6')
  const display = x.func('void *XOpenDisplay(const char *)')(null)
  if (!display) throw new Error('X11')
  const root = x.func('unsigned long XDefaultRootWindow(void *)')(display)
  const focus = x.func('int XGetInputFocus(void *, _Out_ unsigned long *, _Out_ int *)')
  const query = x.func(
    'int XQueryPointer(void *, unsigned long, _Out_ unsigned long *, _Out_ unsigned long *, _Out_ int *, _Out_ int *, _Out_ int *, _Out_ int *, _Out_ uint32_t *)',
  )
  const button = test.func('int XTestFakeButtonEvent(void *, uint32_t, int, unsigned long)')
  const keycode = x.func('uint8_t XKeysymToKeycode(void *, unsigned long)')
  const keyboard = test.func('int XTestFakeKeyEvent(void *, uint32_t, int, unsigned long)')
  const flush = x.func('int XFlush(void *)')
  return {
    matches: (current, id) => current === id,
    current() {
      const active = [0],
        child = [0],
        mask = [0]
      focus(display, active, [0])
      if (!active[0] || active[0] === root) return null
      let window = root
      for (let i = 0; i < 32 && window; i++) {
        if (!query(display, window, [0], child, [0], [0], [0], [0], mask)) return null
        if (window === active[0]) return mask[0] & 0x1fcd ? null : window
        window = child[0]
      }
      return null
    },
    click(_position, back) {
      const code = back ? keycode(display, 0xff51) : 1
      if (!code) return false
      const send = back ? keyboard : button
      const down = send(display, code, 1, 0)
      const up = send(display, code, 0, 0)
      flush(display)
      return Boolean(down && up)
    },
  }
}

let adapter
function createTarget(choice, pointer, displayAt) {
  adapter ??= { darwin, win32, linux }[process.platform]()
  return require('./selection.cjs').bindTarget(adapter, pointer, choice, displayAt)
}
module.exports = { createTarget }
