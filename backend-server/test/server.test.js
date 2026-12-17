import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

const temporaryDirectory = mkdtempSync(join(tmpdir(), 'tomilama-test-'))
process.env.DATABASE_PATH = join(temporaryDirectory, 'test.sqlite')
process.env.FRONTEND_ORIGINS = 'http://localhost:5173'

const [{ httpServer, io }, { db }] = await Promise.all([
  import('../src/server.js'),
  import('../src/database.js'),
])
let baseUrl

before(async () => {
  await new Promise((resolve) => {
    httpServer.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${httpServer.address().port}`
      resolve()
    })
  })
})

after(async () => {
  await new Promise((resolve) => io.close(resolve))
  db.close()
  rmSync(temporaryDirectory, { recursive: true, force: true })
})

async function request(path, token, options = {}) {
  const headers = { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.body ? { 'Content-Type': 'application/json' } : {}) }
  const response = await fetch(`${baseUrl}/api${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  return {
    status: response.status,
    body: response.status === 204 ? null : await response.json(),
  }
}

async function requestImage(path, token) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  return { status: response.status, type: response.headers.get('content-type'), bytes: Buffer.from(await response.arrayBuffer()) }
}

async function register(username, displayName) {
  const result = await request('/auth/register', null, {
    method: 'POST',
    body: { username, displayName, password: 'a-secure-test-password' },
  })
  assert.equal(result.status, 201)
  return result.body
}

test('accounts, direct and group conversations, messages, read state, and statuses persist', async () => {
  const alice = await register('alice', 'Alice Smith')
  const bob = await register('bob', 'Bob Jones')
  const chris = await register('chris', 'Chris Lee')
  const png = { mimeType: 'image/png', data: 'iVBORw0KGgo=' }

  assert.equal((await request('/conversations')).status, 401)
  assert.equal((await request('/auth/register', null, {
    method: 'POST',
    body: { username: 'ALICE', displayName: 'Another Alice', password: 'a-secure-test-password' },
  })).status, 409)

  const search = await request('/users?q=bob', alice.token)
  assert.equal(search.status, 200)
  assert.equal(search.body.users[0].username, 'bob')

  const avatar = await request('/me/avatar', alice.token, {
    method: 'PUT',
    body: { image: png },
  })
  assert.equal(avatar.status, 200)
  assert.match(avatar.body.user.avatarUrl, /^\/users\/.+\/avatar\?v=/)
  assert.equal((await requestImage(avatar.body.user.avatarUrl, bob.token)).status, 200)
  assert.equal((await requestImage(avatar.body.user.avatarUrl, chris.token)).type, 'image/png')

  const direct = await request('/conversations/direct', alice.token, {
    method: 'POST',
    body: { username: 'bob' },
  })
  assert.equal(direct.status, 201)
  const sameDirect = await request('/conversations/direct', bob.token, {
    method: 'POST',
    body: { username: 'alice' },
  })
  assert.equal(sameDirect.body.conversation.id, direct.body.conversation.id)

  const sent = await request(`/conversations/${direct.body.conversation.id}/messages`, alice.token, {
    method: 'POST',
    body: { body: 'Meet at the cafe at six.' },
  })
  assert.equal(sent.status, 201)
  const unread = await request('/conversations', bob.token)
  assert.equal(unread.body.conversations[0].unreadCount, 1)
  const received = await request(`/conversations/${direct.body.conversation.id}/messages`, bob.token)
  assert.equal(received.body.messages[0].body, 'Meet at the cafe at six.')
  const read = await request('/conversations', bob.token)
  assert.equal(read.body.conversations[0].unreadCount, 0)

  const photo = await request(`/conversations/${direct.body.conversation.id}/messages`, alice.token, {
    method: 'POST',
    body: { body: 'A little photo', image: png },
  })
  assert.equal(photo.status, 201)
  assert.equal(photo.body.message.hasImage, true)
  const photoBytes = await requestImage(photo.body.message.imageUrl, bob.token)
  assert.equal(photoBytes.status, 200)
  assert.equal(photoBytes.type, 'image/png')
  assert.deepEqual(photoBytes.bytes, Buffer.from(png.data, 'base64'))
  assert.equal((await requestImage(photo.body.message.imageUrl, chris.token)).status, 404)
  const invalidImage = await request(`/conversations/${direct.body.conversation.id}/messages`, alice.token, {
    method: 'POST',
    body: { image: { ...png, mimeType: 'image/jpeg' } },
  })
  assert.equal(invalidImage.status, 400)

  const group = await request('/conversations/groups', alice.token, {
    method: 'POST',
    body: { title: 'Weekend plans', usernames: ['bob'] },
  })
  assert.equal(group.status, 201)
  assert.equal(group.body.conversation.members.length, 2)
  const added = await request(`/conversations/${group.body.conversation.id}/members`, bob.token, {
    method: 'POST',
    body: { username: 'chris' },
  })
  assert.equal(added.body.conversation.members.length, 3)

  const postedStatus = await request('/statuses', alice.token, {
    method: 'POST',
    body: { body: 'Out for a walk.' },
  })
  assert.equal(postedStatus.status, 201)
  const statusList = await request('/statuses', bob.token)
  assert.equal(statusList.body.statuses[0].body, 'Out for a walk.')
  const photoStatus = await request('/statuses', alice.token, {
    method: 'POST',
    body: { image: png },
  })
  assert.equal(photoStatus.status, 201)
  assert.equal(photoStatus.body.status.hasImage, true)
  const statusImage = await requestImage(photoStatus.body.status.imageUrl, bob.token)
  assert.equal(statusImage.status, 200)
  assert.equal(statusImage.type, 'image/png')
  assert.deepEqual(statusImage.bytes, Buffer.from(png.data, 'base64'))

  const removedAvatar = await request('/me/avatar', alice.token, { method: 'DELETE' })
  assert.equal(removedAvatar.body.user.avatarUrl, null)

  assert.equal((await request('/auth/session', alice.token, { method: 'DELETE' })).status, 204)
  assert.equal((await request('/conversations', alice.token)).status, 401)
  const login = await request('/auth/login', null, {
    method: 'POST',
    body: { username: 'alice', password: 'incorrect-password' },
  })
  assert.equal(login.status, 401)
  assert.equal((await request('/me', chris.token)).status, 200)
})
