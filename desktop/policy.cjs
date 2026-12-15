const { randomUUID } = require('node:crypto')

class Gate {
  constructor(now = Date.now) {
    this.now = now
    this.tickets = new Map()
    this.last = -Infinity
    this.stop()
  }
  enable(online = false) {
    this.validFor = online ? 4500 : 2400
    this.enabled = true
  }
  stop() {
    this.enabled = false
    this.tickets.clear()
  }
  issue() {
    if (!this.enabled) return null
    const now = this.now()
    if (now - this.last < 300) return null
    for (const [token, expiry] of this.tickets) {
      if (expiry <= now) this.tickets.delete(token)
    }
    const token = randomUUID()
    this.tickets.set(token, now + this.validFor)
    return token
  }
  accept(token) {
    const expiry = this.tickets.get(token)
    if (!this.enabled || expiry === undefined) return false
    this.tickets.delete(token)
    const now = this.now()
    if (now >= expiry || now - this.last < 300) return false
    this.tickets.clear()
    this.last = now
    return true
  }
}

function tabUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

module.exports = { Gate, tabUrl }
