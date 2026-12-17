import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const databasePath = resolve(process.env.DATABASE_PATH || 'data/tomilama.sqlite')
mkdirSync(dirname(databasePath), { recursive: true })

export const db = new DatabaseSync(databasePath)

db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL COLLATE NOCASE UNIQUE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    last_seen_at TEXT,
    avatar_image BLOB,
    avatar_mime TEXT,
    avatar_updated_at TEXT
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('direct', 'group')),
    title TEXT,
    direct_key TEXT UNIQUE,
    created_at TEXT NOT NULL,
    image BLOB,
    image_mime TEXT
  );

  CREATE TABLE IF NOT EXISTS conversation_members (
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TEXT NOT NULL,
    last_read_at TEXT,
    PRIMARY KEY (conversation_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS statuses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 500),
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    image BLOB,
    image_mime TEXT
  );

  CREATE INDEX IF NOT EXISTS messages_conversation_created
    ON messages(conversation_id, created_at);
  CREATE INDEX IF NOT EXISTS statuses_expiry
    ON statuses(expires_at);
`)

const existingColumns = (table) => new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(({ name }) => name))
const migrations = [
  ['users', 'avatar_image', 'BLOB'],
  ['users', 'avatar_mime', 'TEXT'],
  ['users', 'avatar_updated_at', 'TEXT'],
  ['messages', 'image', 'BLOB'],
  ['messages', 'image_mime', 'TEXT'],
  ['statuses', 'image', 'BLOB'],
  ['statuses', 'image_mime', 'TEXT'],
]

for (const [table, column, type] of migrations) {
  if (!existingColumns(table).has(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`)
}
