import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync, readlinkSync } from 'node:fs'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
const req = createRequire(import.meta.url)
const yaml = req('js-yaml')
const version = req('../package.json').publishedVersion

test('solo las etiquetas de versión de ShadowClick permiten firmar la distribución', () => {
  const flow = yaml.load(readFileSync('.github/workflows/release-mac.yml', 'utf8'))
  assert.deepEqual(Object.keys(flow.on), ['push'])
  assert.deepEqual(flow.on.push.tags, ['v*.*.*'])
  assert.equal(flow.permissions.contents, 'read')
  assert.equal(flow.jobs.sign.needs, 'build')
  assert.match(flow.jobs.build.if, /0vas\/shadowclick/)
  assert.doesNotMatch(JSON.stringify(flow.jobs.build), /secrets\.|hyperion/i)
  const metadata = flow.jobs.metadata
  assert.deepEqual(metadata.needs, ['build', 'sign', 'desktop'])
  assert.doesNotMatch(JSON.stringify(metadata), /CSC_LINK|APPLE_|contents.*write/)
  const signed = [...metadata.steps, ...flow.jobs.sign.steps].filter((s: any) =>
    /secrets\./.test(JSON.stringify(s)),
  )
  assert.equal(signed.length, 2)
  assert.deepEqual(signed[0].env, { UI_PRIVATE_KEY: '${{ secrets.UI_PRIVATE_KEY }}' })
  assert.equal(signed[0].run, 'node scripts/ui-release.cjs sign')
  assert.match(signed[1].run, /notarize-mac.sh/)
  assert.ok(!Object.hasOwn(signed[1].env, 'UI_PRIVATE_KEY'))
  assert.match(flow.jobs.publish.steps.at(-1).run, /gh release create .*ShadowClick-ui.json/)
  const steps = flow.jobs.sign.steps
  assert.match(steps.at(-1).uses, /upload-artifact@/)
  assert.doesNotMatch(steps.at(-1).with.path, /\.zip/)
  assert.ok(steps.some((s: any) => s.with?.path?.endsWith('-mac-update.zip')))
  assert.ok(flow.jobs.publish.steps.at(-1).run.includes('mac-update.zip'))
  for (const platform of ['mac-update', 'windows-latest', 'ubuntu-latest']) {
    assert.ok(
      metadata.steps.some(
        (s: any) =>
          s.with?.name === 'ShadowClick-' + platform && s.with['digest-mismatch'] === 'error',
      ),
    )
  }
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
  assert.deepEqual(jobs.publish.needs, ['build', 'sign', 'desktop', 'metadata'])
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

test('every tag releases Windows and Linux with individual checksums alongside the signed DMG', () => {
  const { jobs } = yaml.load(readFileSync('.github/workflows/release-mac.yml', 'utf8'))
  const desktop = yaml.load(readFileSync('.github/workflows/desktop.yml', 'utf8'))
  assert.ok(Object.hasOwn(desktop.on, 'workflow_call'))
  assert.equal(jobs.desktop.uses, './.github/workflows/desktop.yml')
  assert.deepEqual(jobs.desktop.secrets, { SIGNPATH_API_TOKEN: '${{ secrets.SIGNPATH_API_TOKEN }}' })
  assert.equal(jobs.desktop.with.sign_windows, true)
  const steps = jobs.publish.steps
  for (const os of ['windows-latest', 'ubuntu-latest']) {
    assert.ok(
      steps.some(
        (s: any) => s.with?.name === 'ShadowClick-' + os && s.with['digest-mismatch'] === 'error',
      ),
    )
  }
  const run = steps.at(-1).run
  assert.match(run, /windows-x64\.exe/)
  assert.match(run, /linux-x86_64\.AppImage/)
  assert.ok(run.indexOf('gh release create') > run.indexOf('sha256sum -c'))
  for (const v of ['win', 'linux', 'dmg'])
    assert.ok(run.slice(run.indexOf('gh release create')).includes('$' + v + '.sha256'))
})

test('both READMEs link directly to all three published packages', () => {
  for (const filename of ['README.md', 'README.es.md']) {
    const text = readFileSync(filename, 'utf8')
    for (const asset of ['linux-x86_64.AppImage', 'windows-x64.exe', 'universal.dmg']) {
      assert.ok(
        text.includes(
          `https://github.com/0vas/shadowclick/releases/download/v${version}/ShadowClick-${version}-` +
            asset,
        ),
        filename + ' ' + asset,
      )
    }
  }
})

test('native jobs exercise the installed app before uploading Windows and Linux artifacts', () => {
  const job = yaml.load(readFileSync('.github/workflows/desktop.yml', 'utf8')).jobs.desktop
  const steps = job.steps
  const upload = steps.findIndex((s: any) => s.with?.name === 'ShadowClick-${{ matrix.os }}')
  for (const platform of ['Windows', 'Linux']) {
    const i = steps.findIndex(
      (s: any) => s.if?.includes(platform) && s.run?.includes('scripts/smoke.cjs'),
    )
    assert.ok(i > steps.findIndex((s: any) => s.run === 'npm run package') && i < upload, platform)
    assert.ok(!steps[i]['continue-on-error'])
    assert.match(steps[i].run, platform === 'Windows' ? /Start-Process/ : /xvfb-run/)
  }
  assert.doesNotMatch(JSON.stringify(req('../package.json').build), /"extension"/)
})

test('both repository landing pages point to the project policies, guide, and desktop source', () => {
  for (const file of ['README.md', 'README.es.md']) {
    const readme = readFileSync(file, 'utf8')
    assert.match(readme, /img\.shields\.io/)
    assert.match(readme, /github\.com\/0vas\/shadowclick\/tree\/main/)
    assert.match(readme, /shadowclick\.0vas\.com\/docs\//)
    for (const name of [
      'LICENSE',
      'CONTRIBUTING.md',
      'SECURITY.md',
      'CODE_OF_CONDUCT.md',
      'PRIVACY.md',
    ]) {
      assert.ok(readme.includes(name))
      assert.ok(statSync(name).size > 200)
    }
  }
  assert.match(readFileSync('LICENSE', 'utf8'), /MIT License/)
  assert.equal(req('../package.json').license, 'MIT')
  assert.match(
    readFileSync('SECURITY.md', 'utf8'),
    /github.com\/0vas\/shadowclick\/security\/advisories\/new/,
  )
})

test('main runs desktop checks, guards tagged builds and deploys just the public site', () => {
  const workflow = (name: string) =>
    yaml.load(readFileSync('.github/workflows/' + name + '.yml', 'utf8'))
  const checks = workflow('desktop')
  assert.deepEqual(checks.on.push.branches, ['main'])
  assert.deepEqual(checks.on.pull_request.branches, ['main'])
  assert.match(JSON.stringify(workflow('release-mac').jobs.build), /is-ancestor HEAD origin\/main/)
  const pages = workflow('pages')
  assert.deepEqual(pages.on.push.branches, ['main'])
  assert.equal(pages.jobs.deploy.needs, 'build')
  assert.equal(pages.jobs.deploy.permissions.pages, 'write')
  assert.equal(pages.jobs.deploy.environment.name, 'github-pages')
  const artifact = pages.jobs.build.steps.find((s: any) =>
    s.uses?.startsWith('actions/upload-pages-artifact@'),
  )
  assert.equal(artifact.with.path, 'web-dist')
  assert.ok(pages.jobs.build.steps.some((s: any) => s.run === 'npm run build:pages'))
})

test('SignPath signs the app before NSIS and gates installation and publication on verified signatures', () => {
  const flow = yaml.load(readFileSync('.github/workflows/desktop.yml', 'utf8'))
  assert.equal(flow.on.workflow_call.inputs.sign_windows.default, false)
  const steps = flow.jobs.desktop.steps
  const requests = steps.filter((s: any) => s.uses?.startsWith('SignPath/'))
  assert.equal(requests.length, 2)
  for (const step of requests) {
    assert.match(step.uses, /@[a-f0-9]{40}$/)
    assert.match(step.if, /inputs.sign_windows/)
    assert.match(step.if, /runner.os == 'Windows'/)
    assert.equal(step.with['wait-for-completion'], true)
    assert.equal(step.with['api-token'], '${{ secrets.SIGNPATH_API_TOKEN }}')
    assert.ok(!step['continue-on-error'])
  }
  const index = (text: string) => steps.findIndex((s: any) => s.run?.includes(text))
  assert.ok(steps.indexOf(requests[0]) < index('verify-windows.ps1'))
  assert.ok(index('verify-windows.ps1') < index('--prepackaged'))
  assert.ok(index('--prepackaged') < steps.indexOf(requests[1]))
  assert.ok(steps.indexOf(requests[1]) < index('Start-Process'))
  const install = steps[index('Start-Process')].run
  assert.ok(install.includes('verify-windows.ps1') && install.indexOf('verify-windows.ps1') < install.indexOf('Start-Process'))
  assert.match(install, /verify-windows\.ps1 .*\$binary/)
  assert.ok(steps.at(-1).with.path.includes('release/*.exe'))
})

test('la entrega exclusiva de interfaz firma solo el paquete de UI y conserva los instaladores previos', () => {
  const { jobs } = yaml.load(readFileSync('.github/workflows/release-mac.yml', 'utf8'))
  assert.equal(jobs.ui.needs, 'build')
  assert.equal(jobs.ui.if, "needs.build.outputs.ui_only == 'true'")
  for (const job of [jobs.desktop, jobs.sign])
    assert.equal(job.if, "needs.build.outputs.ui_only == 'false'")
  assert.match(jobs.build.steps.find((s: any) => s.id === 'version').run, /uiOnlyVersion/)
  const sign = jobs.ui.steps.filter((s: any) => JSON.stringify(s).includes('secrets.'))
  assert.equal(sign.length, 1)
  assert.equal(sign[0].run, 'node scripts/ui-release.cjs sign-ui')
  assert.deepEqual(sign[0].env, { UI_PRIVATE_KEY: '${{ secrets.UI_PRIVATE_KEY }}' })
  assert.equal(jobs.ui.steps.at(-1).with.path, 'release/ShadowClick-ui.json')
  assert.doesNotMatch(JSON.stringify(jobs.ui), /contents.*write|SIGNPATH|APPLE_/)
})
