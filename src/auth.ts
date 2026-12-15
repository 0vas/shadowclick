const bytes = (value: string) => new TextEncoder().encode(value)
const encode = (data: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(data)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')

const hex = (data: Uint8Array) => Array.from(data, (n) => n.toString(16).padStart(2, '0')).join('')
export const clientId = () => 'g' + hex(crypto.getRandomValues(new Uint8Array(16)))
export const createInvite = () => encode(crypto.getRandomValues(new Uint8Array(16)).buffer)
export function normalizeInvite(value: string) {
  return /^[\w-]{22}$/.test(value.trim()) ? value.trim() : null
}

export async function roomId(code: string) {
  const data = bytes('shadowclick/2/room/' + code)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return 'sc' + hex(new Uint8Array(digest))
}

export type Role = 'guest' | 'host'
const keyFor = (code: string) =>
  crypto.subtle.importKey('raw', bytes(code), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ])
const payload = (role: Role, local: string, remote: string) =>
  bytes(JSON.stringify(['shadowclick/2', role, local, remote]))

export async function sign(code: string, role: Role, local: string, remote: string) {
  return encode(await crypto.subtle.sign('HMAC', await keyFor(code), payload(role, local, remote)))
}

export async function verify(proof: string, code: string, role: Role, local: string, remote: string) {
  if (!/^[\w-]{43}$/.test(proof)) return false
  const signature = Uint8Array.from(atob(proof.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  )
  return crypto.subtle.verify('HMAC', await keyFor(code), signature, payload(role, local, remote))
}

export const controller = 'https://0vas.github.io/shadowclick/'
export function inviteLink(code: string) {
  if (normalizeInvite(code) !== code) throw Error('Invitación inválida')
  return controller + '#join=' + code
}
export function inviteFromHash(hash: string) {
  return /^#join=([\w-]{22})$/.exec(hash)?.[1] ?? null
}
