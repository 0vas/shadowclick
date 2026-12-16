type Scope = 'tab' | 'app' | 'desktop'
type Destination = {
  otherSpace?: boolean
  iconOnly?: boolean
  id: string
  name: string
  image: string
  displayId?: string
}
type Access = { screen: boolean; accessibility: boolean; wayland: boolean; addresses: string[] }
type ClickBlock = 'turn' | 'focus' | 'browser' | 'window' | 'display' | 'access'
type Packet = { ID: string; Type: string; Data: string }
type Connection = {
  online?: boolean
  endpoint?: string
  host: string
  key: string
  turn?: RTCIceServer
  invitation?: string
}
type Target = { id?: string; scope: Scope; url: string; practice: boolean }
interface Window {
  practice?: {
    onAppearance: (callback: (language: 'en' | 'es', theme: string) => void) => () => void
  }
  desktop?: {
    platform: string
    locale: string
    appearance: (locale: string, theme: string) => Promise<void>
    shareWhatsApp: () => Promise<'native' | 'web'>
    permissions: () => Promise<Access>
    requestPermissions: () => Promise<Access>
    restart: () => Promise<void>
    openSettings: (kind: string) => Promise<void>
    onSpaceChanged: (callback: () => void) => () => void
    sources: (scope: Scope) => Promise<Destination[]>
    pair: () => Promise<void>
    extension: () => Promise<string>
    openRoom: (host: string, key: string) => Promise<Connection>
    onPacket: (cb: (msg: Packet) => void) => () => void
    dial: (link: string) => Promise<void>
    sendPacket: (id: string, data: string | null) => Promise<void>
    joinRoom: (invitation: string) => Promise<Connection | null>
    copy: (invitation: string) => Promise<void>
    onInvite?: (callback: (url: string) => void) => () => void
    pin: (enabled: boolean) => Promise<boolean>
    minimize: () => Promise<void>
    close: () => Promise<void>
    prepare: (target: Target) => Promise<string>
    start: () => Promise<string>
    pause: () => Promise<void>
    ticket: () => Promise<string | null>
    click: (ticket: string) => Promise<true | ClickBlock>
    cancelOpen: () => Promise<void>
    stop: () => Promise<void>
    onStop: (callback: () => void) => () => void
    present: () => void
  }
}
