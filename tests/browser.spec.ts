import { test, expect, chromium, webkit } from '@playwright/test'
import { spawn, execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { connect, type AddressInfo } from 'node:net'
import { createInterface } from 'node:readline'
import { joinPage } from './join-page'
import { passwordKey } from '../src/auth'
import { Session, initial } from '../src/session'
import { Gate } from '../desktop/policy.cjs'

for (const engine of [chromium, webkit]) {
  for (const protectedRoom of [true, false]) {
    test(
      'browser TLS guest · ' + engine.name() + (protectedRoom ? ' · password' : ' · open'),
      async ({}, testInfo) => {
        test.setTimeout(80000)
        const bin = testInfo.outputPath(process.platform === 'win32' ? 'fixture.exe' : 'fixture')
        execFileSync('go', ['test', '-c', '-o', bin], { cwd: 'relay' })
        const fixture = spawn(bin, ['-test.run=^TestBrowserGuestFixture$'], {
          env: { ...process.env, SC_BROWSER_FIXTURE: '1' },
        })
        const lines = createInterface({ input: fixture.stdout })
        const next = lines[Symbol.asyncIterator]()
        const events: Packet[] = []
        const ready = JSON.parse((await next.next()).value!)
        const hostname = 'browser.trycloudflare.com'
        const proxy = createServer()
        const sockets = new Set<import('node:stream').Duplex>()
        proxy.on('connect', (req, client, head) => {
          if (req.url !== hostname + ':443') return client.destroy()
          const target = connect(Number(ready.ID.split(':')[1]), '127.0.0.1', () => {
            client.write('HTTP/1.1 200 Connection Established\r\n\r\n')
            if (head.length) target.write(head)
            client.pipe(target).pipe(client)
          })
          for (const socket of [client, target]) {
            sockets.add(socket)
            socket.on('error', () => socket.destroy())
          }
        })
        await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve))
        const browser = await engine.launch({
          proxy: { server: 'http://127.0.0.1:' + (proxy.address() as AddressInfo).port },
        })
        // Use the same session and one-use click gate as the desktop host. Only
        // the OS dispatch is replaced, so these tests cannot click a real app.
        const token: string = ready.Data
        const key = token.split('.')[0]
        const gate = new Gate()
        let clicks = 0,
          backs = 0
        let status = initial
        let deliver: ((packet: Packet) => void) | undefined
        const host = new Session(
          'host',
          key,
          (s) => {
            status = s
          },
          '',
          { online: true, host: hostname, key },
          {
            onPacket(cb) {
              deliver = cb
              return () => {
                deliver = undefined
              }
            },
            async sendPacket(ID, Data) {
              fixture.stdin.write(
                JSON.stringify({ ID, Type: Data === null ? 'close' : 'data', Data: Data || '' }) +
                  '\n',
              )
            },
            async dial() {
              throw Error('unexpected dial')
            },
            async stop() {
              gate.stop()
            },
          },
          protectedRoom ? await passwordKey('café', key) : undefined,
        )
        Object.assign(globalThis, {
          window: {
            desktop: {
              start: async () => gate.enable(true),
              ticket: async () => gate.issue(),
              pause: async () => gate.stop(),
              click: async (ticket: string, back = false) => {
                if (!gate.accept(ticket)) return 'turn'
                if (back) backs++
                else clicks++
                return true
              },
            },
          },
        })
        try {
          await host.open()
          const page = await browser.newPage({
            viewport: { width: 390, height: 844 },
            locale: 'es-PE',
            hasTouch: true,
            isMobile: true,
            ignoreHTTPSErrors: true,
          })
          page.setDefaultTimeout(9000)
          page.on('pageerror', (e) => console.log(e.message.slice(0, 140)))
          page.on('console', (m) => {
            if (m.type() === 'error') console.log(m.text().slice(0, 140))
          })
          void (async () => {
            for await (const line of next) {
              if (line.startsWith('{')) {
                const packet = JSON.parse(line)
                events.push(packet)
                deliver?.(packet)
              }
            }
          })()
          const joinGuest = async (token: string) => {
            await joinPage(page, hostname + '/' + token)
            await page.getByLabel('Tu nombre').fill('Sofía')
            await page.getByRole('button', { name: 'Unirme desde el navegador' }).tap()
          }
          await joinGuest(token)
          if (protectedRoom) {
            const password = page.getByLabel('Contraseña de la sala')
            const verify = page.getByRole('button', { name: 'Verificar contraseña' })
            await password.fill('wrong')
            await verify.tap()
            await expect(page.getByText(/Contraseña incorrecta/)).toBeVisible()
            expect(status.members).toHaveLength(0)
            await password.fill('café')
            await verify.tap()
          }
          await expect.poll(() => status.members[0]?.name).toBe('Sofía')
          const member = status.members[0]
          await expect(page.locator('.digits')).toHaveText(member.number)
          await expect(page.locator('.clicker')).toHaveCount(0)
          host.admit(member.id)
          await expect(page.getByText('Estás en la sala')).toBeVisible()
          await host.start()
          const dial = page.getByRole('button', { name: 'Enviar clic' })
          await dial.tap()
          await expect(page.locator('.signal')).toContainText('1 clic')
          expect(status.count).toBe(1)
          expect(clicks).toBe(1)
          expect(events.filter((e) => e.Data.startsWith('click:'))).toHaveLength(1)
          expect(status.lastSender).toBe('Sofía')
          const thumb = page.locator('.backThumb')
          await expect(thumb).toBeEnabled()
          await thumb.tap()
          await thumb.focus()
          await page.keyboard.press('Space')
          await expect.poll(() => clicks + backs).toBe(2)
          expect(backs).toBe(0)
          await expect(thumb).toBeEnabled()
          const box = (await thumb.boundingBox())!
          const x = box.x + box.width / 2,
            y = box.y + box.height / 2
          const handle = thumb.locator('.handle')
          const left = async () => (await handle.boundingBox())!.x
          const originalHandle = await handle.elementHandle()
          const origin = await left()
          await page.mouse.move(x, y)
          await page.mouse.down()
          for (const dx of [0, 12, 32, 96, 8]) {
            await page.mouse.move(x - dx, y)
            expect(Math.abs(origin - (await left()) - dx)).toBeLessThan(1.5)
            await expect(thumb).toHaveAttribute('data-ready', String(dx === 96))
            expect(backs).toBe(0)
          }
          await page.mouse.up()
          await expect.poll(async () => Math.abs(origin - await left())).toBeLessThan(1)
          expect(backs).toBe(0)
          for (const [dx, dy] of [
            [15, 0],
            [80, 70],
            [96, 12],
          ]) {
            if (engine === chromium && dx === 96) {
              const client = await page.context().newCDPSession(page)
              await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
              await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - dx, y: y + dy }] })
              await expect(thumb).toHaveAttribute('data-ready', 'true')
              expect(backs).toBe(0)
              await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
              await client.detach()
              continue
            }
            await page.mouse.move(x, y)
            await page.mouse.down()
            await page.mouse.move(x - dx, y + dy, { steps: 6 })
            expect(backs).toBe(0)
            await page.mouse.up()
          }
          await expect.poll(() => backs).toBe(1)
          // The session briefly disables input after sending. Keep the spring alive.
          expect(await originalHandle!.evaluate((element) => element.isConnected)).toBe(true)
          expect(clicks).toBe(2)
          expect(status.count).toBe(2)
          await expect(thumb).toBeEnabled()
          await page.getByRole('button', { name: 'Preferencias' }).click()
          await expect(page.getByRole('dialog')).toBeVisible()
          await page.getByLabel('Retroceder').selectOption('button')
          await page.keyboard.press('ArrowLeft')
          await page.getByRole('button', { name: 'Listo' }).tap()
          await expect(thumb).toHaveCount(0)
          const back = page.locator('.backButton')
          await expect(back).toBeEnabled()
          expect(backs).toBe(1)
          await back.tap()
          await expect.poll(() => backs).toBe(2)
          host.pause()
          await expect(back).toBeDisabled()
          await expect(page.locator('.clicker')).toBeDisabled()
          await host.start()
          await expect(dial).toBeEnabled()
          if (protectedRoom) host.remove(member.id)
          else {
            const second = await browser.newPage({ locale: 'es-PE', ignoreHTTPSErrors: true })
            second.setDefaultTimeout(9000)
            await joinPage(second, hostname + '/' + token)
            await second.getByLabel('Tu nombre').fill('Alex')
            await second.getByRole('button', { name: 'Unirme desde el navegador' }).click()
            await expect.poll(() => status.members[1]?.name).toBe('Alex')
            await expect(second.locator('.clicker')).toHaveCount(0)
            host.admit(status.members[1].id)
            await expect(second.locator('.clicker')).toBeEnabled()
            await expect(second.locator('.backButton')).toBeVisible()
            await second.keyboard.press('Space')
            await expect(second.locator('.signal')).toContainText('1 clic')
            expect(status.count).toBe(3)
            expect(status.lastSender).toBe('Alex')
            expect(status.members.map((m) => m.count)).toEqual([2, 1])
            await second.getByRole('button', { name: 'Salir de la sala' }).click()
            await expect.poll(() => status.members.length).toBe(1)
            await expect(second.locator('iframe')).toHaveCount(0)
            host.end()
          }
          await expect(page.getByText('Sesión finalizada')).toBeVisible()
          await expect(page.locator('iframe')).toHaveCount(0)
          await page.goto('about:blank')
          await joinGuest(key + '.' + '0'.repeat(64))
          await expect(page.getByText('Sesión finalizada')).toBeVisible({ timeout: 12000 })
          expect(events.filter((e) => e.Type === 'open')).toHaveLength(protectedRoom ? 1 : 2)
        } finally {
          host.end()
          Reflect.deleteProperty(globalThis, 'window')
          await browser.close()
          for (const socket of sockets) socket.destroy()
          proxy.close()
          fixture.stdin.end()
          lines.close()
        }
      },
    )
  }
}
