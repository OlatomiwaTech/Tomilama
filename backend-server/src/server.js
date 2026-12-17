import 'dotenv/config'
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import express from 'express'
import { Server } from 'socket.io'
import { db } from './database.js'

const port = Number(process.env.PORT || 3001)
const allowedOrigins = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

export const app = express()
export const httpServer = createServer(app)
export const io = new Server(httpServer, {
  cors: { origin: allowedOrigins },
})

const onlineSockets = new Map()
const activeCalls = new Map()
const maxImageBytes = 5 * 1024 * 1024
const supportedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const now = () => new Date().toISOString()
const hashToken = (token) => createHash('sha256').update(token).digest('hex')
const conversationRoom = (id) => `conversation:${id}`
const callRoom = (id) => `call:${id}`

function transaction(callback) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = callback()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now())
db.prepare('DELETE FROM statuses WHERE expires_at <= ?').run(now())

app.use(cors({ origin: allowedOrigins }))
app.use(express.json({ limit: '8mb' }))

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    avatarUrl: user.has_avatar
      ? `/users/${user.id}/avatar?v=${encodeURIComponent(user.avatar_updated_at || '')}`
      : null,
  }
}

function parseImage(image) {
  if (!image || typeof image !== 'object' ||
      typeof image.mimeType !== 'string' || !supportedImageTypes.has(image.mimeType) ||
      typeof image.data !== 'string' || image.data.length > Math.ceil(maxImageBytes * 4 / 3) + 4) {
    return { error: 'Choose a JPG, PNG or WebP image smaller than 5 MB.' }
  }
  const data = Buffer.from(image.data, 'base64')
  if (!data.length || data.length > maxImageBytes ||
      data.toString('base64').replace(/=+$/, '') !== image.data.replace(/=+$/, '')) {
    return { error: 'The image is invalid or larger than 5 MB.' }
  }
  const signatures = {
    'image/jpeg': data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff,
    'image/png': data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    'image/webp': data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP',
  }
  if (!signatures[image.mimeType]) return { error: 'That image file is not valid. Choose a JPG, PNG or WebP.' }
  return { data, mimeType: image.mimeType }
}

function mediaUrl(path, id) {
  return `/${path}/${id}/image`
}

function createSession(userId) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(hashToken(token), userId, expiresAt)
  return token
}

function authenticate(request, response, next) {
  const authorization = request.get('authorization') || ''
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!token || token.length > 200) {
    response.status(401).json({ error: 'Please sign in to continue.' })
    return
  }

  const user = db.prepare(`
    SELECT users.id, users.username, users.display_name, users.created_at,
      (users.avatar_image IS NOT NULL) AS has_avatar, users.avatar_updated_at
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).get(hashToken(token), now())

  if (!user) {
    response.status(401).json({ error: 'Your session has expired. Please sign in again.' })
    return
  }
  request.user = user
  next()
}

function conversationFor(userId, conversationId) {
  const conversation = db.prepare(`
    SELECT conversations.*
    FROM conversations
    JOIN conversation_members ON conversation_members.conversation_id = conversations.id
    WHERE conversations.id = ? AND conversation_members.user_id = ?
  `).get(conversationId, userId)
  return conversation
}

function serializeConversation(conversation, userId) {
  const members = db.prepare(`
    SELECT users.id, users.username, users.display_name, users.last_seen_at,
      (users.avatar_image IS NOT NULL) AS has_avatar, users.avatar_updated_at,
      conversation_members.last_read_at
    FROM conversation_members
    JOIN users ON users.id = conversation_members.user_id
    WHERE conversation_members.conversation_id = ?
    ORDER BY users.display_name COLLATE NOCASE
  `).all(conversation.id)
  const lastMessage = db.prepare(`
    SELECT messages.id, messages.body, messages.created_at, messages.sender_id, messages.image_mime,
      users.display_name AS sender_name
    FROM messages
    JOIN users ON users.id = messages.sender_id
    WHERE messages.conversation_id = ?
    ORDER BY messages.created_at DESC
    LIMIT 1
  `).get(conversation.id)
  const currentMember = members.find((member) => member.id === userId)
  const unreadCount = currentMember?.last_read_at
    ? db.prepare(`
      SELECT COUNT(*) AS count FROM messages
      WHERE conversation_id = ? AND sender_id != ? AND created_at > ?
    `).get(conversation.id, userId, currentMember.last_read_at).count
    : db.prepare(`
      SELECT COUNT(*) AS count FROM messages
      WHERE conversation_id = ? AND sender_id != ?
    `).get(conversation.id, userId).count

  const otherMember = members.find((member) => member.id !== userId)
  return {
    id: conversation.id,
    type: conversation.type,
    title: conversation.type === 'direct' ? otherMember?.display_name || 'Conversation' : conversation.title,
    members: members.map(({ id, username, display_name: displayName, last_seen_at: lastSeenAt, has_avatar, avatar_updated_at }) => ({
      id,
      username,
      displayName,
      online: isOnline(id),
      lastSeenAt,
      avatarUrl: has_avatar ? `/users/${id}/avatar?v=${encodeURIComponent(avatar_updated_at || '')}` : null,
    })),
    lastMessage: lastMessage ? {
      id: lastMessage.id,
      body: lastMessage.body,
      createdAt: lastMessage.created_at,
      senderId: lastMessage.sender_id,
      senderName: lastMessage.sender_name,
      hasImage: Boolean(lastMessage.image_mime),
      imageUrl: lastMessage.image_mime ? mediaUrl(`conversations/${conversation.id}/messages`, lastMessage.id) : null,
    } : null,
    unreadCount,
    createdAt: conversation.created_at,
  }
}

function isOnline(userId) {
  return (onlineSockets.get(userId)?.size || 0) > 0
}

function isConversationMember(userId, conversationId) {
  return Boolean(db.prepare(`
    SELECT 1 FROM conversation_members
    WHERE conversation_id = ? AND user_id = ?
  `).get(conversationId, userId))
}

app.post('/api/auth/register', (request, response) => {
  const { username, displayName, password } = request.body || {}
  if (typeof username !== 'string' || !/^[a-zA-Z0-9._-]{3,24}$/.test(username)) {
    response.status(400).json({ error: 'Choose a username with 3–24 letters, numbers, dots, dashes or underscores.' })
    return
  }
  if (typeof displayName !== 'string' || displayName.trim().length < 1 || displayName.trim().length > 40) {
    response.status(400).json({ error: 'Your display name must be between 1 and 40 characters.' })
    return
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    response.status(400).json({ error: 'Use a password between 8 and 128 characters.' })
    return
  }

  const salt = randomBytes(16).toString('base64url')
  const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString('base64url')}`
  const user = {
    id: randomUUID(),
    username: username.trim(),
    displayName: displayName.trim(),
    passwordHash,
    createdAt: now(),
  }
  try {
    db.prepare(`
      INSERT INTO users (id, username, display_name, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(user.id, user.username, user.displayName, user.passwordHash, user.createdAt)
    response.status(201).json({
      token: createSession(user.id),
      user: { id: user.id, username: user.username, displayName: user.displayName },
    })
  } catch (error) {
    if (error.errcode === 2067 || error.code === 'ERR_SQLITE_CONSTRAINT_UNIQUE') {
      response.status(409).json({ error: 'That username is already taken.' })
      return
    }
    throw error
  }
})

app.post('/api/auth/login', (request, response) => {
  const { username, password } = request.body || {}
  if (typeof username !== 'string' || typeof password !== 'string' || password.length > 128) {
    response.status(400).json({ error: 'Enter your username and password.' })
    return
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE').get(username.trim())
  const [salt, storedHash] = user?.password_hash?.split(':') || ['', '']
  const actualHash = scryptSync(password, salt || 'invalid-user', 64)
  const expectedHash = storedHash ? Buffer.from(storedHash, 'base64url') : Buffer.alloc(64)
  if (!user || expectedHash.length !== actualHash.length || !timingSafeEqual(expectedHash, actualHash)) {
    response.status(401).json({ error: 'That username and password don’t match.' })
    return
  }
  response.json({
    token: createSession(user.id),
    user: publicUser(user),
  })
})

app.delete('/api/auth/session', authenticate, (request, response) => {
  const token = request.get('authorization').slice(7)
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
  response.status(204).end()
})

app.get('/api/me', authenticate, (request, response) => {
  response.json({ user: publicUser(request.user) })
})

app.get('/api/users/:id/avatar', authenticate, (request, response) => {
  const user = db.prepare('SELECT avatar_image, avatar_mime FROM users WHERE id = ?').get(request.params.id)
  if (!user?.avatar_image || !supportedImageTypes.has(user.avatar_mime)) {
    response.status(404).json({ error: 'This profile doesn’t have a photo.' })
    return
  }
  response.set({
    'Content-Type': user.avatar_mime,
    'Cache-Control': 'private, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  }).end(user.avatar_image)
})

app.put('/api/me/avatar', authenticate, (request, response) => {
  const image = parseImage(request.body?.image)
  if (image.error) {
    response.status(400).json({ error: image.error })
    return
  }
  const updatedAt = now()
  db.prepare(`
    UPDATE users SET avatar_image = ?, avatar_mime = ?, avatar_updated_at = ? WHERE id = ?
  `).run(image.data, image.mimeType, updatedAt, request.user.id)
  const updatedUser = {
    ...request.user,
    has_avatar: 1,
    avatar_updated_at: updatedAt,
  }
  const result = publicUser(updatedUser)
  io.emit('profile:updated', { user: result })
  response.json({ user: result })
})

app.delete('/api/me/avatar', authenticate, (request, response) => {
  db.prepare(`
    UPDATE users SET avatar_image = NULL, avatar_mime = NULL, avatar_updated_at = NULL WHERE id = ?
  `).run(request.user.id)
  const result = publicUser({ ...request.user, has_avatar: 0, avatar_updated_at: null })
  io.emit('profile:updated', { user: result })
  response.json({ user: result })
})

app.get('/api/users', authenticate, (request, response) => {
  const query = typeof request.query.q === 'string' ? request.query.q.trim().slice(0, 60) : ''
  if (query.length < 2) {
    response.json({ users: [] })
    return
  }
  const users = db.prepare(`
    SELECT id, username, display_name, (avatar_image IS NOT NULL) AS has_avatar, avatar_updated_at
    FROM users
    WHERE id != ? AND (username LIKE ? ESCAPE '!' OR display_name LIKE ? ESCAPE '!')
    ORDER BY display_name COLLATE NOCASE
    LIMIT 20
  `).all(request.user.id, `%${query.replace(/[!%_]/g, '!$&')}%`, `%${query.replace(/[!%_]/g, '!$&')}%`)
  response.json({
    users: users.map((user) => ({ ...publicUser(user), online: isOnline(user.id) })),
  })
})

app.get('/api/conversations', authenticate, (request, response) => {
  const conversations = db.prepare(`
    SELECT conversations.*
    FROM conversations
    JOIN conversation_members ON conversation_members.conversation_id = conversations.id
    WHERE conversation_members.user_id = ?
  `).all(request.user.id)
    .map((conversation) => serializeConversation(conversation, request.user.id))
    .sort((a, b) => (b.lastMessage?.createdAt || b.createdAt).localeCompare(a.lastMessage?.createdAt || a.createdAt))
  response.json({ conversations })
})

app.post('/api/conversations/direct', authenticate, (request, response) => {
  const username = typeof request.body?.username === 'string' ? request.body.username.trim() : ''
  const otherUser = db.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE').get(username)
  if (!otherUser || otherUser.id === request.user.id) {
    response.status(404).json({ error: 'We couldn’t find that person. Check their username and try again.' })
    return
  }

  const directKey = [request.user.id, otherUser.id].sort().join(':')
  let conversation = db.prepare('SELECT * FROM conversations WHERE direct_key = ?').get(directKey)
  if (!conversation) {
    const id = randomUUID()
    const createdAt = now()
    const createConversation = db.prepare(`
      INSERT INTO conversations (id, type, direct_key, created_at)
      VALUES (?, 'direct', ?, ?)
    `)
    const addMember = db.prepare(`
      INSERT INTO conversation_members (conversation_id, user_id, joined_at, last_read_at)
      VALUES (?, ?, ?, ?)
    `)
    try {
      transaction(() => {
        createConversation.run(id, directKey, createdAt)
        addMember.run(id, request.user.id, createdAt, createdAt)
        addMember.run(id, otherUser.id, createdAt, null)
      })
    } catch (error) {
      if (error.errcode !== 2067 && error.code !== 'ERR_SQLITE_CONSTRAINT_UNIQUE') throw error
    }
    conversation = db.prepare('SELECT * FROM conversations WHERE direct_key = ?').get(directKey)
  }

  io.to(`user:${otherUser.id}`).emit('conversation:created', {
    conversation: serializeConversation(conversation, otherUser.id),
  })
  response.status(201).json({ conversation: serializeConversation(conversation, request.user.id) })
})

app.post('/api/conversations/groups', authenticate, (request, response) => {
  const title = typeof request.body?.title === 'string' ? request.body.title.trim() : ''
  const usernames = Array.isArray(request.body?.usernames) ? request.body.usernames : []
  if (title.length < 1 || title.length > 60) {
    response.status(400).json({ error: 'Group names must be between 1 and 60 characters.' })
    return
  }
  if (usernames.length > 31 || usernames.some((name) => typeof name !== 'string')) {
    response.status(400).json({ error: 'Choose up to 31 people for a group.' })
    return
  }
  const people = usernames.length
    ? db.prepare(`SELECT id, username FROM users WHERE username IN (${usernames.map(() => '?').join(',')})`)
      .all(...usernames)
    : []
  const id = randomUUID()
  const createdAt = now()
  const insertConversation = db.prepare(`
    INSERT INTO conversations (id, type, title, created_at) VALUES (?, 'group', ?, ?)
  `)
  const insertMember = db.prepare(`
    INSERT INTO conversation_members (conversation_id, user_id, joined_at, last_read_at)
    VALUES (?, ?, ?, ?)
  `)
  transaction(() => {
    insertConversation.run(id, title, createdAt)
    insertMember.run(id, request.user.id, createdAt, createdAt)
    for (const person of people) insertMember.run(id, person.id, createdAt, null)
  })

  const conversation = db.prepare('SELECT * FROM conversations WHERE id = ?').get(id)
  const result = serializeConversation(conversation, request.user.id)
  response.status(201).json({ conversation: result })
  for (const person of people) {
    io.to(`user:${person.id}`).emit('conversation:created', {
      conversation: serializeConversation(conversation, person.id),
    })
  }
})

app.post('/api/conversations/:id/members', authenticate, (request, response) => {
  const conversation = conversationFor(request.user.id, request.params.id)
  const username = typeof request.body?.username === 'string' ? request.body.username.trim() : ''
  if (!conversation || conversation.type !== 'group') {
    response.status(404).json({ error: 'That group doesn’t exist.' })
    return
  }
  const user = db.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE').get(username)
  if (!user) {
    response.status(404).json({ error: 'We couldn’t find that person.' })
    return
  }
  db.prepare(`
    INSERT OR IGNORE INTO conversation_members (conversation_id, user_id, joined_at)
    VALUES (?, ?, ?)
  `).run(conversation.id, user.id, now())
  const updated = serializeConversation(conversation, request.user.id)
  io.to(conversationRoom(conversation.id)).emit('conversation:updated', { conversation: updated })
  io.to(`user:${user.id}`).emit('conversation:created', {
    conversation: serializeConversation(conversation, user.id),
  })
  response.json({ conversation: updated })
})

app.get('/api/conversations/:id/messages', authenticate, (request, response) => {
  const conversation = conversationFor(request.user.id, request.params.id)
  if (!conversation) {
    response.status(404).json({ error: 'This conversation is no longer available.' })
    return
  }
  const messages = db.prepare(`
    SELECT messages.id, messages.conversation_id, messages.body, messages.created_at,
      messages.sender_id, messages.image_mime, users.display_name AS sender_name
    FROM messages
    JOIN users ON users.id = messages.sender_id
    WHERE messages.conversation_id = ?
    ORDER BY messages.created_at DESC
    LIMIT 100
  `).all(conversation.id).reverse().map((message) => ({
    id: message.id,
    conversationId: message.conversation_id,
    body: message.image_mime && message.body === 'Photo' ? '' : message.body,
    createdAt: message.created_at,
    senderId: message.sender_id,
    senderName: message.sender_name,
    hasImage: Boolean(message.image_mime),
    imageUrl: message.image_mime ? mediaUrl(`conversations/${conversation.id}/messages`, message.id) : null,
  }))
  db.prepare(`
    UPDATE conversation_members SET last_read_at = ?
    WHERE conversation_id = ? AND user_id = ?
  `).run(now(), conversation.id, request.user.id)
  response.json({ messages })
})

app.post('/api/conversations/:id/messages', authenticate, (request, response) => {
  const conversation = conversationFor(request.user.id, request.params.id)
  const body = typeof request.body?.body === 'string' ? request.body.body.trim() : ''
  if (!conversation) {
    response.status(404).json({ error: 'This conversation is no longer available.' })
    return
  }
  const image = request.body?.image ? parseImage(request.body.image) : null
  if (image?.error) {
    response.status(400).json({ error: image.error })
    return
  }
  if ((body.length < 1 && !image) || body.length > 4000) {
    response.status(400).json({ error: 'Messages must be between 1 and 4,000 characters.' })
    return
  }
  const messageId = randomUUID()
  const message = {
    id: messageId,
    conversationId: conversation.id,
    body,
    createdAt: now(),
    senderId: request.user.id,
    senderName: request.user.display_name,
    hasImage: Boolean(image),
    imageUrl: image ? mediaUrl(`conversations/${conversation.id}/messages`, messageId) : null,
  }
  db.prepare(`
    INSERT INTO messages (id, conversation_id, sender_id, body, created_at, image, image_mime)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(message.id, message.conversationId, message.senderId, body || (image ? 'Photo' : ''), message.createdAt, image?.data || null, image?.mimeType || null)
  db.prepare('UPDATE conversation_members SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?')
    .run(message.createdAt, conversation.id, request.user.id)
  io.to(conversationRoom(conversation.id)).emit('message:new', message)
  response.status(201).json({ message })
})

app.get('/api/conversations/:conversationId/messages/:messageId/image', authenticate, (request, response) => {
  if (!conversationFor(request.user.id, request.params.conversationId)) {
    response.status(404).json({ error: 'This conversation is no longer available.' })
    return
  }
  const image = db.prepare(`
    SELECT image, image_mime FROM messages
    WHERE id = ? AND conversation_id = ?
  `).get(request.params.messageId, request.params.conversationId)
  if (!image?.image || !supportedImageTypes.has(image.image_mime)) {
    response.status(404).json({ error: 'This image is no longer available.' })
    return
  }
  response.set({
    'Content-Type': image.image_mime,
    'Cache-Control': 'private, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  }).end(image.image)
})

app.get('/api/statuses', authenticate, (request, response) => {
  const statuses = db.prepare(`
    SELECT statuses.id, statuses.user_id, statuses.body, statuses.created_at, statuses.expires_at,
      statuses.image_mime, users.avatar_image IS NOT NULL AS has_avatar, users.avatar_updated_at,
      users.username, users.display_name
    FROM statuses
    JOIN users ON users.id = statuses.user_id
    WHERE statuses.expires_at > ?
      AND NOT EXISTS (
        SELECT 1 FROM statuses newer
        WHERE newer.user_id = statuses.user_id
          AND newer.created_at > statuses.created_at
          AND newer.expires_at > ?
      )
    ORDER BY statuses.created_at DESC
  `).all(now(), now()).map((status) => ({
    id: status.id,
    userId: status.user_id,
    username: status.username,
    displayName: status.display_name,
    body: status.image_mime && status.body === 'Photo' ? '' : status.body,
    createdAt: status.created_at,
    expiresAt: status.expires_at,
    hasImage: Boolean(status.image_mime),
    imageUrl: status.image_mime ? mediaUrl('statuses', status.id) : null,
    avatarUrl: status.has_avatar ? `/users/${status.user_id}/avatar?v=${encodeURIComponent(status.avatar_updated_at || '')}` : null,
  }))
  response.json({ statuses })
})

app.post('/api/statuses', authenticate, (request, response) => {
  const body = typeof request.body?.body === 'string' ? request.body.body.trim() : ''
  const image = request.body?.image ? parseImage(request.body.image) : null
  if (image?.error) {
    response.status(400).json({ error: image.error })
    return
  }
  if ((body.length < 1 && !image) || body.length > 500) {
    response.status(400).json({ error: 'Statuses can be up to 500 characters.' })
    return
  }
  const status = {
    id: randomUUID(),
    userId: request.user.id,
    username: request.user.username,
    displayName: request.user.display_name,
    body: body || (image ? 'Photo' : ''),
    createdAt: now(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    hasImage: Boolean(image),
    imageUrl: image ? mediaUrl('statuses', '') : null,
  }
  db.prepare(`
    INSERT INTO statuses (id, user_id, body, created_at, expires_at, image, image_mime)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(status.id, status.userId, status.body, status.createdAt, status.expiresAt, image?.data || null, image?.mimeType || null)
  status.imageUrl = image ? mediaUrl('statuses', status.id) : null
  if (image) status.body = body
  status.avatarUrl = request.user.has_avatar
    ? `/users/${request.user.id}/avatar?v=${encodeURIComponent(request.user.avatar_updated_at || '')}`
    : null
  io.emit('status:new', { status })
  response.status(201).json({ status })
})

app.get('/api/statuses/:id/image', authenticate, (request, response) => {
  const image = db.prepare(`
    SELECT image, image_mime FROM statuses WHERE id = ? AND expires_at > ?
  `).get(request.params.id, now())
  if (!image?.image || !supportedImageTypes.has(image.image_mime)) {
    response.status(404).json({ error: 'This status image has expired or is no longer available.' })
    return
  }
  response.set({
    'Content-Type': image.image_mime,
    'Cache-Control': 'private, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  }).end(image.image)
})

app.delete('/api/statuses/:id', authenticate, (request, response) => {
  const result = db.prepare('DELETE FROM statuses WHERE id = ? AND user_id = ?')
    .run(request.params.id, request.user.id)
  if (result.changes === 0) {
    response.status(404).json({ error: 'That status could not be found.' })
    return
  }
  io.emit('status:deleted', { id: request.params.id })
  response.status(204).end()
})

app.use((error, _request, response, _next) => {
  console.error(error)
  if (response.headersSent) return
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500
  response.status(status).json({
    error: status === 413 ? 'That image is too large to upload.' : 'Something went wrong. Please try again.',
  })
})

io.use((socket, next) => {
  const token = socket.handshake.auth?.token
  if (typeof token !== 'string' || token.length > 200) {
    next(new Error('Please sign in to connect.'))
    return
  }
  const user = db.prepare(`
    SELECT id, username, display_name
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).get(hashToken(token), now())
  if (!user) {
    next(new Error('Your session has expired. Please sign in again.'))
    return
  }
  socket.data.user = user
  next()
})

function callMembershipError(socket, conversationId) {
  if (!isConversationMember(socket.data.user.id, conversationId)) {
    socket.emit('server:error', { message: 'You are no longer a member of this conversation.' })
    return true
  }
  return false
}

io.on('connection', (socket) => {
  const { user } = socket.data
  socket.join(`user:${user.id}`)
  const conversations = db.prepare(`
    SELECT conversation_id FROM conversation_members WHERE user_id = ?
  `).all(user.id)
  for (const conversation of conversations) socket.join(conversationRoom(conversation.conversation_id))

  const userSocketSet = onlineSockets.get(user.id) || new Set()
  userSocketSet.add(socket.id)
  onlineSockets.set(user.id, userSocketSet)
  io.emit('presence:update', { userId: user.id, online: true })

  socket.on('conversation:join', (conversationId) => {
    if (typeof conversationId !== 'string' || !isConversationMember(user.id, conversationId)) return
    socket.join(conversationRoom(conversationId))
  })

  socket.on('call:start', ({ conversationId, type } = {}, acknowledge = () => {}) => {
    if (typeof conversationId !== 'string' || callMembershipError(socket, conversationId)) {
      acknowledge({ error: 'This conversation is unavailable.' })
      return
    }
    if (!['audio', 'video'].includes(type)) {
      acknowledge({ error: 'Choose an audio or video call.' })
      return
    }
    const existing = [...activeCalls.values()].find((call) => call.conversationId === conversationId)
    if (existing) {
      acknowledge({ error: 'There is already a call in this conversation.' })
      return
    }
    const callId = randomUUID()
    activeCalls.set(callId, { conversationId, hostId: user.id, type })
    socket.data.callId = callId
    socket.to(conversationRoom(conversationId)).emit('call:incoming', {
      callId,
      conversationId,
      type,
      caller: publicUser(user),
    })
    acknowledge({ callId })
  })

  socket.on('call:join', ({ conversationId, callId } = {}, acknowledge = () => {}) => {
    const call = activeCalls.get(callId)
    if (!call || call.conversationId !== conversationId || callMembershipError(socket, conversationId)) {
      acknowledge({ error: 'This call has ended or is unavailable.' })
      return
    }
    socket.data.callId = callId
    const room = callRoom(callId)
    const peers = [...(io.sockets.adapter.rooms.get(room) || [])]
      .filter((socketId) => socketId !== socket.id)
      .map((socketId) => {
        const peer = io.sockets.sockets.get(socketId)
        return peer ? { socketId, user: publicUser(peer.data.user) } : null
      })
      .filter(Boolean)
    socket.join(room)
    socket.to(room).emit('call:peer-joined', { callId, socketId: socket.id, user: publicUser(user) })
    acknowledge({ ok: true, peers })
  })

  socket.on('call:signal', ({ callId, toSocketId, description, candidate } = {}) => {
    const target = io.sockets.sockets.get(toSocketId)
    if (!activeCalls.has(callId) || socket.data.callId !== callId || target?.data.callId !== callId) return
    if (!description && !candidate) return
    target.emit('call:signal', {
      callId,
      fromSocketId: socket.id,
      description,
      candidate,
    })
  })

  socket.on('call:decline', ({ callId } = {}) => {
    const call = activeCalls.get(callId)
    if (!call || !isConversationMember(user.id, call.conversationId)) return
    io.to(conversationRoom(call.conversationId)).emit('call:declined', { callId, user: publicUser(user) })
    const memberCount = db.prepare(`
      SELECT COUNT(*) AS count FROM conversation_members WHERE conversation_id = ?
    `).get(call.conversationId).count
    if (memberCount <= 2) {
      activeCalls.delete(callId)
      io.to(conversationRoom(call.conversationId)).emit('call:ended', { callId })
    }
  })

  socket.on('call:leave', ({ callId } = {}) => {
    const call = activeCalls.get(callId)
    if (!call) return
    socket.leave(callRoom(callId))
    socket.data.callId = null
    socket.to(callRoom(callId)).emit('call:peer-left', { callId, socketId: socket.id })
    if (call.hostId === user.id) {
      io.to(callRoom(callId)).emit('call:ended', { callId })
      io.to(conversationRoom(call.conversationId)).emit('call:ended', { callId })
      activeCalls.delete(callId)
    }
  })

  socket.on('disconnect', () => {
    const sockets = onlineSockets.get(user.id)
    sockets?.delete(socket.id)
    if (sockets?.size === 0) {
      onlineSockets.delete(user.id)
      db.prepare('UPDATE users SET last_seen_at = ? WHERE id = ?').run(now(), user.id)
      io.emit('presence:update', { userId: user.id, online: false })
    }
    const call = activeCalls.get(socket.data.callId)
    if (call && call.hostId === user.id) {
      io.to(callRoom(socket.data.callId)).emit('call:ended', { callId: socket.data.callId })
      io.to(conversationRoom(call.conversationId)).emit('call:ended', { callId: socket.data.callId })
      activeCalls.delete(socket.data.callId)
    } else if (call) {
      socket.to(callRoom(socket.data.callId)).emit('call:peer-left', { callId: socket.data.callId, socketId: socket.id })
    }
  })
})

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const shutdown = () => {
    io.close(() => {
      db.close()
      process.exit(0)
    })
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
  httpServer.listen(port, () => {
    console.log(`Tomilama API listening on http://localhost:${port}`)
  })
}
