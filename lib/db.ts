import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

export type Db = Database.Database

export function createDb(dbPath?: string): Db {
  const p = dbPath ?? process.env.DB_PATH ?? path.join(process.cwd(), 'data', 'license.db')
  if (p !== ':memory:') {
    const dir = path.dirname(p)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  }
  const db = new Database(p)
  db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      pc_count      INTEGER NOT NULL DEFAULT 1,
      created_at    INTEGER NOT NULL DEFAULT (unixepoch())
    );
    CREATE TABLE IF NOT EXISTS activations (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id    INTEGER NOT NULL REFERENCES clients(id),
      hardware_id  TEXT NOT NULL,
      license_key  TEXT NOT NULL,
      activated_at INTEGER NOT NULL DEFAULT (unixepoch()),
      UNIQUE(client_id, hardware_id)
    );
  `)
  return db
}

let _db: Db | null = null
export function getDb(): Db {
  if (!_db) _db = createDb()
  return _db
}
