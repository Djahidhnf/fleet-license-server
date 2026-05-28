import bcrypt from 'bcryptjs'
import type { Db } from './db'

export type ClientRecord = {
  id: number
  username: string
  pc_count: number
  created_at: number
  activation_count: number
}

export async function createClient(db: Db, username: string, password: string, pcCount: number): Promise<void> {
  const hash = await bcrypt.hash(password, 10)
  db.prepare('INSERT INTO clients (username, password_hash, pc_count) VALUES (?, ?, ?)').run(username, hash, pcCount)
}

export function listClients(db: Db): ClientRecord[] {
  return db.prepare(`
    SELECT c.id, c.username, c.pc_count, c.created_at,
           COUNT(a.id) as activation_count
    FROM clients c
    LEFT JOIN activations a ON a.client_id = c.id
    GROUP BY c.id
    ORDER BY c.created_at DESC
  `).all() as ClientRecord[]
}

export function updatePcCount(db: Db, clientId: number, pcCount: number): boolean {
  const result = db.prepare('UPDATE clients SET pc_count = ? WHERE id = ?').run(pcCount, clientId)
  return result.changes > 0
}
