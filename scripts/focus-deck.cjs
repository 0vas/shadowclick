const { expect } = require('@playwright/test')

// Electron can emit "window" before macOS finishes activating the space.
// Check the actual key window after activation, including after a resume.
async function focusDeck(app, deck) {
  await deck.locator('.pageNumber').waitFor({ state: 'visible', timeout: 12000 })
  const win = await app.browserWindow(deck)
  await expect
    .poll(
      async () => {
        if (await win.evaluate((w) => w.isVisible() && w.isFocused())) return true
        await app.evaluate(({ app }) => app.focus({ steal: true }))
        return win.evaluate((w) => {
          if (w.isMinimized()) w.restore()
          w.show()
          w.focus()
          return w.isVisible() && w.isFocused()
        })
      },
      {
        timeout: 12000,
        intervals: [100, 250, 500, 1000],
        message: 'The presentation must be visible and focused. Check for an OS dialog.',
      },
    )
    .toBe(true)
}
module.exports = { focusDeck }
