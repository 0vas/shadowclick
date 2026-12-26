export function parseInvite(token: string) {
  const match =
    /^([a-z0-9][a-z0-9-]{0,62}\.(?:trycloudflare\.com|app\.lhr\.life)|(?:\d{1,3}\.){3}\d{1,3})\/([\w-]{22})\.([a-f0-9]{64})$/.exec(
      token,
    )
  if (!match) return
  const [, host, key, pin] = match
  const online = host.endsWith('.trycloudflare.com') || host.endsWith('.app.lhr.life')
  if (!online && host.split('.').some((n) => String(Number(n)) !== n || Number(n) > 255)) return
  return { host, key, pin, online, token }
}

export function roomProvider(code: string) {
  const raw = code.trim()
  if (raw.length > 260) return
  const prefix = ['https://shadowclick.0vas.com/join/#', 'https://0vas.github.io/shadowclick/join/#', 'shadowclick://join/#'].find(
    (start) => raw.startsWith(start),
  )
  if (!prefix) return
  const invite = parseInvite(raw.slice(prefix.length))
  if (!invite) return
  if (!invite.online) return 'local'
  return invite.host.endsWith('.app.lhr.life') ? 'localhost.run' : 'Cloudflare'
}
