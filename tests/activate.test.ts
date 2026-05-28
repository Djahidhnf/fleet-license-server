import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import forge from 'node-forge'
import bcrypt from 'bcryptjs'
import { createDb, type Db } from '../lib/db'
import { activateClient, ActivationError } from '../lib/activate'

let privateKeyPem: string
let db: Db

beforeAll(() => {
  const kp = forge.pki.rsa.generateKeyPair(1024)
  privateKeyPem = forge.pki.privateKeyToPem(kp.privateKey)
})

beforeEach(async () => {
  db = createDb(':memory:')
  const hash = await bcrypt.hash('password123', 10)
  db.prepare('INSERT INTO clients (username, password_hash, pc_count) VALUES (?, ?, ?)').run('testuser', hash, 2)
})

describe('activateClient', () => {
  it('returns a FLEET- key on success', async () => {
    const key = await activateClient(db, 'testuser', 'password123', 'hw001', privateKeyPem)
    expect(key).toMatch(/^FLEET-/)
  })

  it('decrements pc_count after activation', async () => {
    await activateClient(db, 'testuser', 'password123', 'hw001', privateKeyPem)
    const row = db.prepare('SELECT pc_count FROM clients WHERE username = ?').get('testuser') as { pc_count: number }
    expect(row.pc_count).toBe(1)
  })

  it('returns the same key on re-activation with same hardware_id', async () => {
    const key1 = await activateClient(db, 'testuser', 'password123', 'hw001', privateKeyPem)
    const key2 = await activateClient(db, 'testuser', 'password123', 'hw001', privateKeyPem)
    expect(key1).toBe(key2)
  })

  it('does not decrement pc_count on re-activation', async () => {
    await activateClient(db, 'testuser', 'password123', 'hw001', privateKeyPem)
    await activateClient(db, 'testuser', 'password123', 'hw001', privateKeyPem)
    const row = db.prepare('SELECT pc_count FROM clients WHERE username = ?').get('testuser') as { pc_count: number }
    expect(row.pc_count).toBe(1)
  })

  it('throws ActivationError(401) on wrong password', async () => {
    await expect(activateClient(db, 'testuser', 'wrongpass', 'hw001', privateKeyPem))
      .rejects.toMatchObject({ status: 401 })
  })

  it('throws ActivationError(401) on unknown username', async () => {
    await expect(activateClient(db, 'nobody', 'password123', 'hw001', privateKeyPem))
      .rejects.toMatchObject({ status: 401 })
  })

  it('throws ActivationError(403) when pc_count is 0', async () => {
    db.prepare('UPDATE clients SET pc_count = 0 WHERE username = ?').run('testuser')
    await expect(activateClient(db, 'testuser', 'password123', 'hw001', privateKeyPem))
      .rejects.toMatchObject({ status: 403 })
  })

  it('returns the same key when the same hardware_id activates under different clients', async () => {
    const hash2 = await bcrypt.hash('pass2', 10)
    db.prepare('INSERT INTO clients (username, password_hash, pc_count) VALUES (?, ?, ?)').run('otheruser', hash2, 1)
    // ClientA activates hw001
    const key1 = await activateClient(db, 'testuser', 'password123', 'hw001', privateKeyPem)
    // ClientB with valid credentials submits the same hardware_id — must get the same key
    const key2 = await activateClient(db, 'otheruser', 'pass2', 'hw001', privateKeyPem)
    expect(key1).toBe(key2)
  })
})
