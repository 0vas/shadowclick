import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync, readlinkSync } from 'node:fs'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
const req = createRequire(import.meta.url)
const yaml = req('js-yaml')

test('solo las etiquetas de versión de ShadowClick permiten firmar la distribución', () => {
  const flow = yaml.load(readFileSync('.github/workflows/release-mac.yml', 'utf8'))
  assert.deepEqual(Object.keys(flow.on), ['push'])
  assert.deepEqual(flow.on.push.tags, ['v*.*.*'])
  assert.equal(flow.permissions.contents, 'read')
  assert.equal(flow.jobs.sign.needs, 'build')
  assert.match(flow.jobs.build.if, /0vas\/shadowclick/)
  assert.doesNotMatch(JSON.stringify(flow.jobs.build), /secrets\.|hyperion/i)
  const signed = flow.jobs.sign.steps.filter((s: any) => /secrets\./.test(JSON.stringify(s)))
  assert.equal(signed.length, 1)
  assert.match(signed[0].run, /notarize-mac.sh/)
  const steps = flow.jobs.sign.steps
  assert.match(steps.at(-1).uses, /upload-artifact@/)
  assert.doesNotMatch(steps.at(-1).with.path, /\.zip/)
  assert.ok(steps.some((s: any) => s.run?.includes('verify-install')))
})
test('rechaza etiquetas que no coinciden con package.json y package-lock.json', () => {
  const { versionFromTag } = req('../scripts/mac-version.cjs')
  assert.equal(versionFromTag('v1.0.2', '1.0.2', '1.0.2'), '1.0.2')
  for (const tag of ['v1.0.2-rc', '1.0.2', 'v1.0.20', 'v1.0.2/../any', 'v01.0.2']) {
    assert.throws(() => versionFromTag(tag, '1.0.2', '1.0.2'))
  }
  assert.throws(() => versionFromTag('v1.0.2', '1.0.2', '1.0.1'))
})
const volume = process.env.TEST_MAC_VOLUME
test(
  'el DMG permite arrastrar la app a Aplicaciones y abrirla en ambos chips',
  { skip: !volume },
  () => {
    const contents = join(volume!, 'ShadowClick.app/Contents')
    assert.equal(readlinkSync(join(volume!, 'Applications')), '/Applications')
    assert.ok(statSync(join(volume!, '.DS_Store')).size > 0)
    assert.equal(statSync(volume!).mode & 0o555, 0o555)
    assert.equal(statSync(join(contents, 'CodeResources')).mode & 0o444, 0o444)
    for (const file of [
      'MacOS/ShadowClick',
      'Resources/shadow-relay',
      'Resources/cloudflared',
      'Resources/shadow-spaces',
      'Frameworks/Electron Framework.framework/Electron Framework',
    ]) {
      for (const arch of ['arm64', 'x86_64'])
        execFileSync('lipo', [join(contents, file), '-verify_arch', arch])
    }
  },
)
test('la publicación comprueba el SHA del DMG firmado y separa permisos de escritura y firma', () => {
  const { jobs } = yaml.load(readFileSync('.github/workflows/release-mac.yml', 'utf8'))
  assert.deepEqual(jobs.publish.needs, ['build', 'sign'])
  assert.equal(jobs.publish.permissions.contents, 'write')
  assert.doesNotMatch(JSON.stringify(jobs.publish), /CSC_LINK|APPLE_|checkout@/)
  const run = jobs.publish.steps.at(-1).run
  assert.ok(
    run.includes('sha256sum -c') && run.indexOf('sha256sum -c') < run.indexOf('gh release create'),
  )
  assert.match(run, /--verify-tag/)
})

test('Finder installer is language neutral with space for the status bar', () => {
  const svg = readFileSync('build/install.svg', 'utf8')
  assert.doesNotMatch(svg, /Instala|Arrastra|Después/)
  const layout = readFileSync('scripts/mac-dmg.sh', 'utf8')
  const centers = [...layout.matchAll(/'y':(\d+)}/g)].slice(-2)
  assert.equal(centers.length, 2)
  for (const [, y] of centers) assert.ok(Number(y) + 82 <= 240)
})
