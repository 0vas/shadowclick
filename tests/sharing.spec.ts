import { test, expect, _electron as electron, type Page } from '@playwright/test'
const press = (p: Page, name: string) =>
  p.getByRole('button', { name, exact: true }).click({ timeout: 2500 })
const launch = (fixture = true) =>
  electron.launch({
    args: ['.', ...(fixture ? ['--shadowclick-test-deck'] : []), '--shadowclick-language=es'],
    env: { ...process.env, SHADOWCLICK_TEST: '1' },
  })
async function openPicker(p: Page) {
  await p.getByLabel('Conexión').selectOption({ index: 1 })
  await press(p, 'Crear sala')
  await p.locator('code').waitFor({ timeout: 13000 })
  await press(p, 'Elegir destino')
}
test('Al iniciar se explican permisos y el usuario puede continuar sin captura', async ({}, info) => {
  const app = await launch()
  try {
    const p = await app.firstWindow()
    await expect(p.getByRole('heading', { name: 'Permisos del equipo' })).toBeVisible({
      timeout: 2500,
    })
    await expect(p.getByText(/Accesibilidad/).first()).toBeVisible()
    await p.screenshot({ path: info.outputPath('permisos.png'), scale: 'css' })
    await press(p, 'Continuar')
    await press(p, 'Crear sala')
    await expect(p.locator('.source')).toHaveCount(0)
    await expect(p.getByLabel('Conexión')).toBeVisible()
  } finally {
    await app.close()
  }
})
test('Selector con vistas previas, selección por ID sin atajo y rechazo de fuentes que desaparecen', async ({}, info) => {
  const app = await launch(false)
  try {
    const p = await app.firstWindow()
    await p.locator('main').waitFor()
    if (await p.getByRole('button', { name: 'Continuar' }).isVisible()) await press(p, 'Continuar')
    await app.evaluate(({ desktopCapturer, systemPreferences, nativeImage, screen, app }) => {
      systemPreferences.getMediaAccessStatus = () => 'granted'
      systemPreferences.isTrustedAccessibilityClient = () => true
      const thumbnail = nativeImage
        .createFromPath(app.getAppPath() + '/build/icon.png')
        .resize({ width: 170 })
      desktopCapturer.getSources = async ({ types }) =>
        ['Diapositivas', 'Notas'].map((name, i) => ({
          name,
          id: types.includes('window') ? 'window:' + (123450 + i) + ':0' : 'screen:' + i + ':0',
          display_id: String(screen.getPrimaryDisplay().id),
          appIcon: thumbnail,
          thumbnail,
        }))
    })
    await press(p, 'Crear sala')
    await openPicker(p)
    await press(p, 'Aplicación')
    await expect(p.getByRole('button', { name: 'Diapositivas' })).toBeVisible({ timeout: 2500 })
    await press(p, 'Diapositivas')
    await expect(p.locator('button[aria-pressed=true] img')).toHaveCount(1)
    await p.screenshot({ path: info.outputPath('ventanas.png'), scale: 'css' })
    await press(p, 'Pantalla completa')
    await expect(p.locator('.source img').first()).toBeVisible()
    await press(p, 'Aplicación')
    await press(p, 'Notas')
    await app.evaluate(({ desktopCapturer }) => {
      desktopCapturer.getSources = async () => []
    })
    await press(p, 'Compartir')
    await expect(p.getByRole('alert')).toContainText('disponible')
    await press(p, 'Cancelar')
    await expect(p.locator('.room code')).toBeVisible()
  } finally {
    await app.close()
  }
})
test('Internet automático sin IP pública y ventana fija en el selector', async ({}, info) => {
  const app = await launch()
  try {
    const p = await app.firstWindow()
    await p.locator('.access').waitFor()
    expect(await p.evaluate(() => [innerWidth, innerHeight])).toEqual([328, 464])
    await press(p, 'Continuar')
    await press(p, 'Crear sala')
    await expect(p.getByLabel('Conexión')).toHaveValue('internet')
    await expect(p.getByLabel('IP pública')).toHaveCount(0)
    await expect(p.getByText(/Cloudflare/)).toBeVisible()
    await expect(p.getByRole('button', { name: 'Crear sala' })).toBeEnabled()
    await p.screenshot({ path: info.outputPath('internet.png'), scale: 'css' })
  } finally {
    await app.close()
  }
})
test('El enlace de escritorio abre el formulario y espera confirmación', async () => {
  const link =
    'shadowclick://join/#one-two.trycloudflare.com/' + 's'.repeat(22) + '.' + 'a'.repeat(64)
  const app = await electron.launch({
    args: ['.', '--shadowclick-test-deck', '--shadowclick-language=es', link],
    env: { ...process.env, SHADOWCLICK_TEST: '1' },
  })
  try {
    const p = await app.firstWindow()
    await press(p, 'Continuar')
    await expect(p.getByLabel('Código de sala')).toHaveValue(link)
    await expect(p.getByRole('button', { name: 'Unirme', exact: true })).toBeDisabled()
    await press(p, 'Inicio')
    await app.evaluate(({ app }, url) => {
      app.emit('open-url', { preventDefault() {} }, url)
    }, link)
    await expect(p.getByLabel('Código de sala')).toHaveValue(link)
  } finally {
    await app.close()
  }
})
test('La solicitud de Accesibilidad se hace solo al elegir Solicitar permisos en macOS', async () => {
  test.skip(process.platform !== 'darwin')
  const app = await launch()
  try {
    const p = await app.firstWindow()
    await app.evaluate(({ systemPreferences }) => {
      const state = globalThis as any
      state.asked = 0
      systemPreferences.getMediaAccessStatus = () => 'granted'
      systemPreferences.isTrustedAccessibilityClient = (prompt) => {
        if (prompt) state.asked++
        return state.asked > 0
      }
    })
    await p.reload()
    await expect(p.getByRole('button', { name: 'Solicitar permisos' })).toBeVisible()
    expect(await app.evaluate(() => (globalThis as any).asked)).toBe(0)
    await press(p, 'Solicitar permisos')
    await expect(p.getByText('Permitido', { exact: true })).toHaveCount(2)
    expect(await app.evaluate(() => (globalThis as any).asked)).toBe(1)
  } finally {
    await app.close()
  }
})
test('Una huella TLS alterada impide entrar incluso con el secreto de sala correcto', async () => {
  const host = await launch()
  const guest = await launch()
  try {
    const p = await host.firstWindow()
    const g = await guest.firstWindow()
    await press(p, 'Continuar')
    await press(p, 'Crear sala')
    await p.getByLabel('Conexión').selectOption({ index: 1 })
    await press(p, 'Crear sala')
    const invite = await p.locator('code').innerText({ timeout: 14000 })
    await press(g, 'Continuar')
    await press(g, 'Unirme a una sala')
    await g.getByLabel('Tu nombre').fill('Ejemplo')
    await g
      .getByLabel('Código de sala')
      .fill(invite.slice(0, -1) + (invite.endsWith('a') ? 'b' : 'a'))
    await press(g, 'Unirme')
    await expect(g.getByText('Sesión finalizada')).toBeVisible({ timeout: 22000 })
    await expect(p.locator('.person')).toHaveCount(0)
    await press(p, 'Cerrar sala')
  } finally {
    await guest.close()
    await host.close()
  }
})

test('Cancelar la verificación conserva la configuración y permite crear una sala local', async ({}, info) => {
  const app = await launch()
  try {
    const p = await app.firstWindow()
    await press(p, 'Continuar')
    await press(p, 'Crear sala')
    await app.evaluate(({ ipcMain }) => {
      const original = (ipcMain as any)._invokeHandlers.get('openRoom')
      ipcMain.removeHandler('openRoom')
      ipcMain.handle('openRoom', (event, host, key) => {
        if (host !== 'internet') return original(event, host, key)
        return new Promise((_, reject) => {
          setTimeout(
            () => event.sender.send('packet', { Type: 'progress', Data: 'localhost.run' }),
            200,
          )
          ;(globalThis as any).rejectStale = () => reject(Error('timeout'))
        })
      })
    })
    await press(p, 'Crear sala')
    await expect(p.getByText(/Probando localhost.run/)).toBeVisible()
    await p.screenshot({ path: info.outputPath('backup.png'), scale: 'css' })
    await press(p, 'Cancelar')
    await expect(p.getByLabel('Conexión')).toHaveValue('internet')
    await app.evaluate(() => (globalThis as any).rejectStale())
    await p.getByLabel('Conexión').focus()
    await expect(p.getByRole('alert')).toHaveCount(0)
    await p.getByLabel('Conexión').selectOption({ index: 1 })
    await press(p, 'Crear sala')
    await expect(p.locator('code')).toBeVisible({ timeout: 10000 })
    await expect(p.getByText(/Red local · Solo/)).toBeVisible()
    await press(p, 'Cerrar sala')
  } finally {
    await app.close()
  }
})

test('solo aplicación y pantalla, contraseña opcional, sin acceso por pestaña', async () => {
  const app = await launch(false)
  try {
    const p = await app.firstWindow()
    await press(p, 'Continuar')
    await press(p, 'Crear sala')
    const password = p.locator('input[type=password]')
    const create = p.getByRole('button', { name: 'Crear sala' })
    const toggle = p.getByRole('switch', { name: 'Agregar contraseña' })
    await expect(toggle).not.toBeChecked({ timeout: 800 })
    await expect(password).toHaveCount(0)
    await expect(create).toBeEnabled()
    const bounds = await create.boundingBox()
    await toggle.press('Space', { timeout: 1000 })
    await expect(toggle).toBeChecked()
    await expect(password).toHaveValue('')
    await expect(create).toBeDisabled()
    for (const short of ['a', 'ab', 'abc', '😀😀😀', ' abc ']) {
      await password.fill(short)
      await expect(create).toBeDisabled({ timeout: 1000 })
    }
    await expect(p.getByRole('alert')).toContainText('4 caracteres')
    await password.fill('1234')
    await expect(create).toBeEnabled()
    await expect(password).toHaveAccessibleName('Contraseña')
    expect(await create.boundingBox()).toEqual(bounds)
    await toggle.click()
    await expect(password).toHaveCount(0)
    await expect(create).toBeEnabled()
    await toggle.click()
    await expect(password).toHaveValue('')
    await expect(password).toHaveAttribute('placeholder', 'Mínimo 4 caracteres')
    await expect(p.getByRole('alert')).toHaveCount(0)
    await password.fill('ab')
    await toggle.click()
    await expect(create).toBeEnabled()
    await expect(p.getByRole('alert')).toHaveCount(0)
    await expect(p.getByLabel('Conexión')).toHaveValue('internet')
    expect(await p.locator('main').evaluate((m) => m.scrollHeight - m.clientHeight)).toBe(0)
    await openPicker(p)
    await expect(p.locator('.modes button')).toHaveCount(2, { timeout: 1000 })
    await expect(p.getByRole('button', { name: 'Aplicación' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      await p.evaluate(() => window.desktop!.prepare({ scope: 'tab', practice: true } as any)),
    ).toBe('Elige un destino.')
  } finally {
    await app.close()
  }
})

test('contraseña incorrecta bloquea el acceso y la correcta aún requiere admisión', async () => {
  const host = await launch(),
    guest = await launch()
  try {
    const h = await host.firstWindow(),
      g = await guest.firstWindow()
    await press(h, 'Continuar')
    await press(h, 'Crear sala')
    await h.getByLabel('Conexión').selectOption({ index: 1 })
    await h.getByRole('switch', { name: 'Agregar contraseña' }).click()
    await h.getByLabel('Contraseña').fill('abc')
    await expect(h.getByRole('button', { name: 'Crear sala' })).toBeDisabled()
    const secret = 'a7!z'
    await h.getByLabel('Contraseña').fill(secret)
    await expect(h.getByRole('button', { name: 'Crear sala' })).toBeEnabled({ timeout: 1000 })
    await press(h, 'Crear sala')
    const code = await h.locator('code').innerText({ timeout: 14000 })
    expect(code).not.toContain(secret)
    await press(g, 'Continuar')
    await press(g, 'Unirme a una sala')
    await g.getByLabel('Tu nombre').fill('Alex')
    await g.getByLabel('Código de sala').fill(code)
    await press(g, 'Unirme')
    const field = g.getByLabel('Contraseña de la sala')
    await expect(field).toBeVisible({ timeout: 12000 })
    await expect(h.locator('.person')).toHaveCount(0)
    await field.fill('incorrecta')
    await press(g, 'Verificar contraseña')
    await expect(g.getByRole('status')).toContainText('incorrecta')
    await expect(h.locator('.person')).toHaveCount(0)
    await field.fill(secret)
    await press(g, 'Verificar contraseña')
    await expect(g.locator('.digits')).toBeVisible()
    await expect(h.locator('.person')).toContainText('Alex')
    await expect(g.locator('.clicker')).toHaveCount(0)
    await press(h, 'Admitir a Alex')
    await expect(g.getByText('Estás en la sala')).toBeVisible()
    await press(h, 'Cerrar sala')
    await press(h, 'Crear sala')
    await expect(h.getByRole('switch', { name: 'Agregar contraseña' })).not.toBeChecked()
    await expect(h.locator('input[type=password]')).toHaveCount(0)
  } finally {
    await guest.close()
    await host.close()
  }
})
