// Two hosted runners. Only coordination travels through Actions. All actual app
// messages (including login, click and pause) must traverse the public tunnel.
const { _electron: electron, expect } = require('@playwright/test')
const { mkdtempSync, writeFileSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { execFileSync } = require('node:child_process')
const { randomUUID } = require('node:crypto')
const { setTimeout: delay } = require('node:timers/promises')
const assert = require('node:assert/strict')
const { identity, seal, receipt } = require('./privacy.cjs')
const { download } = require('./download.cjs')
const { parseConnection } = require('../../desktop/connection.cjs')

const apps = []
const dir = mkdtempSync(join(tmpdir(), 'shadowclick-remote-'))
let stage = 'setup'
function progress(label) {
  stage = label
  console.log(label)
}
const press = (p, name) => p.getByRole('button', { name, exact: true }).click()
const name = (topic) => 'wan-' + process.env.GITHUB_RUN_ATTEMPT + '-' + topic
async function publish(topic, value) {
  const { default: client } = await import('@actions/artifact')
  const file = join(dir, topic)
  writeFileSync(file, value, { flag: 'wx' })
  await client.uploadArtifact(name(topic), [file], dir, { retentionDays: 1 })
}
async function receive(topic) {
  const { default: client } = await import('@actions/artifact')
  const deadline = Date.now() + 180000
  while (Date.now() < deadline) {
    const { artifacts } = await client.listArtifacts()
    const item = artifacts.find((a) => a.name === name(topic))
    if (item) {
      assert(item.size < 8192)
      const folder = join(dir, 'in-' + topic)
      await download(client, item.id, folder)
      return readFileSync(join(folder, topic), 'utf8')
    }
    await delay(2500)
  }
  throw Error('Timed out waiting for peer')
}
async function launch(options) {
  const env = { ...process.env }
  for (const k of Object.keys(env)) if (/^(ACTIONS_|GITHUB_|GH_|RUNNER_)/.test(k)) delete env[k]
  const app = await electron.launch({ ...options, env, timeout: 30000 })
  apps.push(app)
  const page = await app.firstWindow()
  page.setDefaultTimeout(15000)
  return page
}
async function host(p) {
  progress('Waiting for Windows guest key')
  const key = await receive('public')
  await press(p, 'Crear sala')
  await expect(p.getByLabel('Conexión')).toHaveValue('internet')
  await expect(p.locator('.source')).toHaveCount(0)
  const password = randomUUID()
  await p.getByRole('switch', { name: 'Agregar contraseña' }).click()
  await p.getByLabel('Contraseña').fill(password)
  progress('Opening an Internet room')
  for (let i = 0; i < 2; i++) {
    await press(p, 'Crear sala')
    await p.locator('code,[role=alert]').first().waitFor({ timeout: 30000 })
    if (await p.locator('code').isVisible()) break
    if (i === 0) {
      progress('Retrying initial tunnel setup')
      await delay(2000)
    }
  }
  const invitation = await p.locator('code').innerText()
  const network = parseConnection(invitation)
  assert(network && /\.(trycloudflare\.com|app\.lhr\.life)$/.test(network.host))
  progress(
    'Protected room via ' +
      (network.host.endsWith('.app.lhr.life') ? 'localhost.run' : 'Cloudflare'),
  )
  await publish('offer', seal(key, { invitation, password }))
  progress('Comparing guest verification number')
  const confirmation = await receive('receipt')
  await press(p, 'Gestionar ponentes')
  const pin = await p.locator('.person .number').innerText()
  assert.equal(receipt(password, pin), confirmation)
  await press(p, 'Admitir a Alex')
  const first = await present(p, 'Orbit', invitation)
  progress('Verified slide 1 → 2. Changing to an independent window')
  const second = await present(p, 'Luna', invitation)
  await expect(first.locator('span')).toHaveText('2')
  await expect(second.locator('span')).toHaveText('2')
  progress('Verified target change, guest admission, two isolated native clicks and same room')
  await press(p, 'Pausar clics')
  await receive('finished')
  progress('Closing the room and checking the host returns home')
  await p.getByRole('button', { name: 'Cerrar sala', exact: true }).press('Enter')
  await expect(p.getByRole('button', { name: 'Crear sala', exact: true })).toBeVisible()
  await receive('closed')
}
async function present(p, title, invitation) {
  const second = title === 'Luna'
  const deck = await launch({
    args: [
      join(__dirname, 'slides.cjs'),
      '--user-data-dir=' + join(dir, title),
      ...(second ? ['--second-deck'] : []),
    ],
  })
  await expect(deck.locator('span')).toHaveText('1')
  const win = await apps.at(-1).browserWindow(deck)
  const id = await win.evaluate((w) => w.getMediaSourceId().split(':')[1])
  assert(/^\d+$/.test(id))
  await press(p, second ? 'Cambiar destino' : 'Elegir destino')
  if (second) await receive('paused')
  await p
    .locator('.source')
    .filter({ hasText: title + ' Slides' })
    .click()
  await press(p, 'Compartir')
  if (second) {
    await press(p, 'Gestionar ponentes')
    await press(p, 'Mostrar código')
  }
  const current = await p.locator('code').innerText()
  assert(require('./diagnose.cjs').sameRoom(invitation, current))
  if (current !== invitation) await expect(p.locator('.renewed')).toBeVisible()
  await expect(p.locator('.person')).toContainText('Alex')
  if (second) await press(p, 'Volver al mando')
  await press(p, second ? 'Reanudar clics' : 'Iniciar presentación')
  await expect(p.getByRole('button', { name: 'Pausar clics' })).toBeVisible()
  execFileSync(
    'xdotool',
    ['windowactivate', '--sync', id, 'mousemove', '--window', id, '400', '300'],
    { timeout: 10000 },
  )
  await expect.poll(() => win.evaluate((w) => w.isFocused())).toBe(true)
  progress('Waiting for a native click on ' + title)
  await publish('ready-' + title, 'ready')
  await expect(deck.locator('span')).toHaveText('2', { timeout: 60000 })
  await expect(p.locator('.signal')).toContainText(second ? '2 clics' : '1 clic')
  return deck
}
async function guest(p) {
  progress('Requesting encrypted invitation from Linux')
  const guest = identity()
  await publish('public', guest.key)
  const { invitation, password } = guest.open(await receive('offer'))
  const network = parseConnection(invitation)
  assert(/\.(trycloudflare\.com|app\.lhr\.life)$/.test(network?.host))
  const field = p.getByLabel('Contraseña de la sala')
  const ended = p.getByRole('button', { name: 'Volver al inicio', exact: true })
  // Only retry an initial network disconnect. Never retry a password or a click.
  for (let attempt = 1; attempt <= 2; attempt++) {
    progress('Joining over the public route, attempt ' + attempt)
    await press(p, 'Unirme a una sala')
    await p.getByLabel('Código de sala').fill(invitation)
    await p.getByLabel('Tu nombre').fill('Alex')
    await press(p, 'Unirme')
    await field.or(ended).first().waitFor({ timeout: 35000 })
    if (await field.isVisible()) break
    const { diagnose } = require('./diagnose.cjs')
    console.log('Disconnected before password prompt. Tunnel check:', await diagnose(network))
    if (attempt === 2) throw Error('Guest could not connect')
    await press(p, 'Volver al inicio')
    await delay(2000)
  }
  await field.fill('incorrecta')
  await press(p, 'Verificar contraseña')
  await expect(p.getByRole('status')).toContainText('incorrecta', { timeout: 12000 })
  progress('Wrong password rejected. Verifying room access')
  await field.fill(password)
  await press(p, 'Verificar contraseña')
  const digits = await p.locator('.digits').innerText()
  await expect(p.locator('.clicker')).toHaveCount(0)
  await publish('receipt', receipt(password, digits))
  await receive('ready-Orbit')
  progress('Sending one click from Windows')
  await p.locator('.clicker:enabled').click()
  try {
    await expect(p.locator('.signal')).toContainText('1 clic', { timeout: 15000 })
  } catch (error) {
    // Never log room data, codes, hostnames or raw error messages.
    const text = await p.locator('body').innerText()
    const symptoms = ['activar la presentación', 'ventana y el puntero', 'revisar sus permisos',
      'Espera a que se active', 'Sesión finalizada', 'En pausa', 'Clic bloqueado', 'En vivo']
    console.log('Guest status:', symptoms.find((label) => text.includes(label)) || 'unknown')
    throw error
  }
  await expect(p.locator('.signal')).toContainText('En pausa', { timeout: 15000 })
  await expect(p.locator('.clicker')).toBeDisabled()
  await press(p, 'Modo compacto')
  await expect.poll(() => p.evaluate(() => innerHeight)).toBeLessThanOrEqual(60)
  await publish('paused', 'paused')
  await receive('ready-Luna')
  progress('Sending a click from the compact remote to the new target')
  await p.locator('.clicker:enabled').click()
  await expect(p.locator('.signal')).toContainText('2 clics', { timeout: 15000 })
  await expect(p.locator('.clicker')).toBeDisabled()
  await expect(p.locator('.clicker')).toHaveAccessibleName('En pausa')
  await publish('finished', 'finished')
  await expect(p.getByText('Sesión finalizada')).toBeVisible({ timeout: 45000 })
  await expect.poll(() => p.evaluate(() => innerHeight)).toBe(464)
  await publish('closed', 'closed')
}
async function run() {
  assert(process.env.GITHUB_ACTIONS === 'true' && process.env.SC_RUNNER === 'github-hosted')
  assert(
    process.env.GITHUB_REPOSITORY === '0vas/shadowclick' &&
      process.env.GITHUB_EVENT_NAME === 'push',
  )
  assert(
    process.env.SC_BINARY && process.env.ACTIONS_RUNTIME_TOKEN && process.env.ACTIONS_RESULTS_URL,
  )
  progress('Starting the packaged application')
  const p = await launch({
    executablePath: process.env.SC_BINARY,
    args: ['--shadowclick-language=es', '--user-data-dir=' + join(dir, 'app')],
  })
  await press(p, 'Continuar')
  if (process.platform === 'linux') await host(p)
  else {
    assert(process.platform === 'win32')
    await guest(p)
  }
  console.log('PASS public Internet session')
}
run()
  .catch((error) => {
    // Never log assertion data, locators, invitation URLs or screenshots.
    console.error(
      'Failed during ' + stage + ' (' + error.name + ')',
      error.stack?.match(/run\.cjs:\d+:\d+/)?.[0] || '',
    )
    process.exitCode = 1
  })
  .finally(async () => {
    for (const app of apps) await app.close().catch(() => {})
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
  })
