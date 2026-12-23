function bindTarget(adapter, pointer, choice, displayAt) {
  const mode = choice.scope === 'app' ? 'window' : 'screen'
  const match = new RegExp('^' + mode + ':(\\d+):[01]$').exec(choice.id)
  if (!match || (mode === 'screen' && !choice.displayId)) throw Error('Destino no válido')
  const selected = Number(match[1])
  return {
    click(back = false) {
      const position = pointer()
      if (mode === 'screen' && displayAt(position) !== choice.displayId) return false
      const current = adapter.current(position)
      if (!current) return false
      try {
        if (mode === 'window' && !adapter.matches(current, selected, position)) return false
        const now = pointer()
        if (now.x !== position.x || now.y !== position.y) return false
        return adapter.click(position, back)
      } finally {
        adapter.release?.(current)
      }
    },
    dispose() {},
  }
}
// AppKit's global origin is at the bottom left of the primary display.
// Electron and CoreGraphics use its top left, even on secondary displays.
function macWindowMatches(selected, pid, position, height, hitTest, ownerOf) {
  if (!Number.isSafeInteger(selected) || selected <= 0 || pid <= 0 || height <= 0) return false
  const hit = hitTest({ x: position.x, y: height - position.y })
  return hit === selected && ownerOf(selected) === pid
}
module.exports = { bindTarget, macWindowMatches }
