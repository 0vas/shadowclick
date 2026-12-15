// Import only GitHub Actions sealed boxes for the selected repository. Never read raw credentials.
const { execFileSync } = require('node:child_process')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const repo = '0vas/shadowclick'
const prefix = 'repos/' + repo + '/actions/secrets'
const names = [
  'CSC_LINK',
  'CSC_KEY_PASSWORD',
  'APPLE_ID',
  'APPLE_APP_SPECIFIC_PASSWORD',
  'APPLE_TEAM_ID',
]

function api(route, body) {
  const args = ['api', '--hostname', 'github.com', route]
  if (body) args.push('--method', 'PUT', '--input', '-', '--silent')
  const result = execFileSync('gh', args, {
    input: body ? JSON.stringify(body) : undefined,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  if (!body) return JSON.parse(result)
}
function install(data, request = api, apply = true) {
  if (
    data.repository !== repo ||
    !data.secrets ||
    Object.keys(data.secrets).length !== names.length
  )
    throw Error('Configuración de destino inválida')
  for (const name of names) {
    const value = data.secrets[name]
    if (
      typeof value !== 'string' ||
      Buffer.from(value, 'base64').length <= 48 ||
      Buffer.from(value, 'base64').toString('base64') !== value
    )
      throw Error('Secreto cifrado incompleto')
  }
  const current = request(prefix + '/public-key')
  if (!current.key_id || data.key_id !== current.key_id) throw Error('La clave pública cambió')
  const present = new Set()
  for (let page = 1; ; page++) {
    const result = request(prefix + '?per_page=100&page=' + page)
    for (const row of result.secrets) present.add(row.name)
    if (result.secrets.length < 100) break
  }
  const missing = names.filter((name) => !present.has(name))
  if (apply)
    for (const name of missing)
      request(prefix + '/' + name, { key_id: data.key_id, encrypted_value: data.secrets[name] })
  return missing.length
}
if (require.main === module) {
  try {
    const apply = process.argv[2] === '--apply'
    const file = process.argv[3] || path.join(__dirname, 'sealed.json')
    const n = install(JSON.parse(readFileSync(file, 'utf8')), api, apply)
    console.log(
      repo,
      apply ? 'Secretos añadidos' : 'Verificación sin cambios. Secretos pendientes',
      n,
    )
  } catch {
    console.error(
      'Comprueba la sesión de GitHub CLI, los permisos de administración, el archivo y la vigencia de la clave. Puedes reintentar sin sobrescribir valores existentes.',
    )
    process.exitCode = 1
  }
}
module.exports = { install }
