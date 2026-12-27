import { test, expect, _electron as electron } from '@playwright/test'
import { PNG } from 'pngjs'
import jsQR from 'jsqr'

for (const lang of ['es', 'en']) {
  test('QR from the desktop room · ' + lang, async ({}, info) => {
    const es = lang === 'es'
    const app = await electron.launch({
      args: ['.', '--shadowclick-test-deck', '--shadowclick-language=' + lang],
      env: { ...process.env, SHADOWCLICK_TEST: '1' },
    })
    try {
      const p = await app.firstWindow()
      p.setDefaultTimeout(4500)
      await p.emulateMedia({
        reducedMotion: es ? 'no-preference' : 'reduce',
        colorScheme: es ? 'light' : 'dark',
      })
      const button = (name: string) => p.getByRole('button', { name, exact: true })
      const share = button(es ? 'Compartir' : 'Share')
      const whatsapp = button(es ? 'Compartir por WhatsApp' : 'Share via WhatsApp')
      const email = button(es ? 'Compartir por correo' : 'Share via email')
      const qr = button(es ? 'Generar QR' : 'Generate QR')
      await app.evaluate(({ ipcMain, shell }, es) => {
        ipcMain.removeHandler('openRoom')
        ipcMain.handle('openRoom', (_event, mode, key) => {
          const host = es ? 'a-long-example-tunnel.trycloudflare.com' : 'sample.app.lhr.life'
          return {
            online: true,
            host,
            key,
            invitation:
              'https://shadowclick.0vas.com/join/#' + host + '/' + key + '.' + 'a'.repeat(64),
          }
        })
        shell.openExternal = async () => {
          Reflect.set(globalThis, 'openedExternal', true)
        }
      }, es)
      await button(es ? 'Continuar' : 'Continue').click()
      const create = button(es ? 'Crear sala' : 'Create room')
      await create.click()
      if (es) {
        await p.getByRole('switch', { name: 'Agregar contraseña' }).click()
        await p.getByLabel('Contraseña').fill('secreto-123')
      }
      await create.click()
      let url = await p.locator('code').innerText()
      await expect(share).toBeVisible({ timeout: 1200 })
      await expect(whatsapp).toHaveCount(0)
      await expect(qr).toHaveCount(0)
      await expect(email).toHaveCount(0)
      await p.screenshot({ path: info.outputPath('lobby.png'), mask: [p.locator('code')] })
      const requests: string[] = []
      p.on('request', (r) => {
        if (/^https?:/.test(r.url())) requests.push(r.url())
      })
      const lobby = p.locator('main.room')
      await expect(p.getByRole('dialog')).toHaveCount(0)
      await expect(button(es ? 'Elegir destino' : 'Choose target')).toBeVisible()
      const image = lobby.getByRole('img', { name: es ? 'QR de la sala' : 'Room QR' })
      const shuriken = button(
        es ? 'Toca la shuriken para ver el QR' : 'Tap the shuriken to see QR code',
      )
      const back = button(es ? 'Toca para ver la shuriken' : 'Tap to see the shuriken')
      const canvas = lobby.locator('canvas')
      const webgl = await p.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
      if (webgl) {
        await expect(shuriken).toBeVisible()
        await expect(canvas).toHaveAttribute('data-scene', 'shuriken', { timeout: 8000 })
        await expect(image).toHaveCount(0)
        await p.screenshot({ path: info.outputPath('shuriken.png') })
        await shuriken.click()
        if (es) {
          await expect(canvas).toHaveAttribute('data-scene', 'revealing')
          await expect(image).toHaveCount(0)
        }
      }
      await expect(image).toBeVisible()
      const rect = await image.boundingBox()
      expect(rect!.width).toBeGreaterThanOrEqual(240)
      const decode = async () => {
        await image.evaluate(async (svg) => {
          await Promise.all(svg.getAnimations({ subtree: true }).map((a) => a.finished))
        })
        const png = PNG.sync.read(await image.screenshot({ scale: 'css' }))
        const code = jsQR(new Uint8ClampedArray(png.data), png.width, png.height)
        expect(code?.data).toBe(url)
        expect(code?.data).not.toContain('secreto-123')
      }
      await decode()
      if (!es) {
        url = url.replace('sample.app.lhr.life', 'renewed.app.lhr.life')
        await app.evaluate(
          ({ BrowserWindow }, next) =>
            BrowserWindow.getAllWindows()[0].webContents.send('packet', {
              Type: 'invitation',
              ID: '',
              Data: next,
            }),
          url,
        )
        await expect(p.locator('code')).toHaveText(url, { timeout: 1200 })
        await expect(p.getByText('New link')).toBeVisible()
        await expect(image).toBeVisible()
        await decode()
      }
      expect(await p.evaluate(() => [innerWidth, innerHeight])).toEqual([328, 464])
      expect(
        await lobby.evaluate(
          (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
        ),
      ).toBe(true)
      await p.mouse.move(275, 85)
      expect(await image.boundingBox()).toEqual(rect)
      await p.screenshot({ path: info.outputPath('qr.png') })
      if (webgl) {
        await back.click()
        await expect(canvas).toHaveAttribute('data-scene', 'shuriken')
        await shuriken.press('Enter')
        await expect(image).toBeVisible()
        await decode()
      }
      expect(requests).toEqual([])
      expect(await app.evaluate(() => Reflect.get(globalThis, 'openedExternal'))).toBeFalsy()
      await share.click()
      await expect(qr).toHaveCount(0)
      await expect(whatsapp).toBeVisible()
      await expect(email).toBeVisible()
      await expect(p.getByRole('dialog').getByRole('button')).toHaveCount(3)
      await p.screenshot({ path: info.outputPath('share.png') })
      await p.keyboard.press('Escape')
      await expect(p.getByRole('dialog')).toHaveCount(0)
      await expect(share).toBeFocused()
      await button(es ? 'Gestionar ponentes' : 'Manage speakers').click()
      await expect(image).toHaveCount(0)
      await button(es ? 'Mostrar invitación' : 'Show invitation').click()
      await expect(p.locator('code')).toHaveText(url)
      await button(es ? 'Bloquear acceso' : 'Lock room').click()
      await expect(canvas).toHaveCount(0)
      await expect(share).toHaveCount(0)
      await expect(image).toHaveCount(0)
      await button(es ? 'Abrir admisión' : 'Unlock room').click()
      await expect(share).toBeVisible()
      if (webgl) await expect(shuriken).toBeVisible()
      const packet = (Type: string, Data: string) =>
        app.evaluate(
          ({ BrowserWindow }, msg) =>
            BrowserWindow.getAllWindows()[0].webContents.send('packet', msg),
          { Type, ID: 'a'.repeat(48), Data },
        )
      if (!es) {
        await packet('open', '123456')
        await packet('data', 'name:Alex')
        await expect(button('Manage speakers')).toContainText('1 waiting')
        await p.mouse.move(4, 4)
        await expect(button('Manage speakers')).toHaveCSS('background-color', 'rgb(255, 206, 112)')
        await button('Manage speakers').hover()
        await expect(button('Manage speakers')).toHaveCSS('background-color', 'rgb(255, 223, 153)')
        await button('Manage speakers').click()
        await button('Admit Alex').click()
        await expect(p.locator('.person')).toContainText('Alex')
        url = url.replace('renewed.app.lhr.life', 'again.app.lhr.life')
        await packet('invitation', url)
        await expect(p.locator('code')).toHaveText(url)
        await expect(p.locator('.person.admitted, .person .admitted')).toHaveCount(1)
        await packet('reconnecting', '')
        await expect(p.getByRole('status')).toContainText('Reconnecting')
        await expect(share).toHaveCount(0)
        await expect(p.locator('code,.person')).toHaveCount(0)
        url = url.replace('again.app.lhr.life', 'another.trycloudflare.com')
        await packet('invitation', url)
        await expect(share).toBeVisible()
        await expect(p.locator('.person')).toHaveCount(0)
      }
      await button(es ? 'Elegir destino' : 'Choose target').click()
      await button(es ? 'Cancelar' : 'Cancel').click()
      await expect(p.locator('code')).toHaveText(url)
      await app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()[0].webContents.send('stopped', 'tunnel'),
      )
      await expect(p.locator('dialog')).toHaveCount(0)
      await expect(share).toHaveCount(0)
      await expect(p.getByRole('status')).toContainText(es ? 'túnel' : 'tunnel')
    } finally {
      await app.close()
    }
  })
}
