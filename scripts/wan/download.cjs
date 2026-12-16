const { setTimeout: delay } = require('node:timers/promises')

// Actions can list an artifact just before its ID resolves on the other runner.
// Retry the exact same ID only. Never replay a room action or a click.
async function download(client, id, path, wait = delay) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await client.downloadArtifact(id, { path })
    } catch (error) {
      if (error.name !== 'ArtifactNotFoundError' || attempt >= 4) throw error
      await wait(2000)
    }
  }
}
module.exports = { download }
