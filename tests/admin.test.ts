import { describe, it, expect, beforeEach } from 'vitest'
import { createDb, type Db } from '../lib/db'
import { createClient, listClients, updatePcCount } from '../lib/admin'

let db: Db

beforeEach(() => {
  db = createDb(':memory:')
})

describe('createClient', () => {
  it('inserts client with correct username and pc_count', async () => {
    await createClient(db, 'alice', 'secret', 3)
    const row = db.prepare('SELECT username, pc_count FROM clients WHERE username = ?').get('alice') as { username: string; pc_count: number }
    expect(row.username).toBe('alice')
    expect(row.pc_count).toBe(3)
  })

  it('throws on duplicate username', async () => {
    await createClient(db, 'alice', 'secret', 1)
    await expect(createClient(db, 'alice', 'other', 1)).rejects.toThrow()
  })
})

describe('listClients', () => {
  it('returns empty array when no clients', () => {
    expect(listClients(db)).toEqual([])
  })

  it('includes activation_count field', async () => {
    await createClient(db, 'bob', 'pass', 2)
    const [client] = listClients(db)
    expect(client.username).toBe('bob')
    expect(client.activation_count).toBe(0)
  })
})

describe('updatePcCount', () => {
  it('updates pc_count and returns true', async () => {
    await createClient(db, 'carol', 'pass', 1)
    const { id } = db.prepare('SELECT id FROM clients WHERE username = ?').get('carol') as { id: number }
    expect(updatePcCount(db, id, 5)).toBe(true)
    const row = db.prepare('SELECT pc_count FROM clients WHERE id = ?').get(id) as { pc_count: number }
    expect(row.pc_count).toBe(5)
  })

  it('returns false for non-existent id', () => {
    expect(updatePcCount(db, 9999, 5)).toBe(false)
  })
})
