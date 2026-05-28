import bcrypt from 'bcryptjs'
import type { Db } from './db'
import { generateLicenseKey } from './keygen'

type ClientRow = { id: number; password_hash: string; pc_count: number }
type ActivationRow = { license_key: string }

export class ActivationError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export async function activateClient(
  db: Db,
  username: string,
  password: string,
  hardwareId: string,
  privateKeyPem: string,
): Promise<string> {
  const client = db
    .prepare('SELECT id, password_hash, pc_count FROM clients WHERE username = ?')
    .get(username) as ClientRow | undefined

  if (!client) throw new ActivationError(401, 'Identifiants invalides')

  const valid = await bcrypt.compare(password, client.password_hash)
  if (!valid) throw new ActivationError(401, 'Identifiants invalides')

  const existing = db
    .prepare('SELECT license_key FROM activations WHERE hardware_id = ? AND client_id = ?')
    .get(hardwareId, client.id) as ActivationRow | undefined
  if (existing) return existing.license_key

  if (client.pc_count <= 0) throw new ActivationError(403, 'Aucun emplacement PC disponible')

  const licenseKey = generateLicenseKey(hardwareId, privateKeyPem, client.id)

  try {
    db.transaction(() => {
      db.prepare('INSERT INTO activations (client_id, hardware_id, license_key) VALUES (?, ?, ?)').run(client.id, hardwareId, licenseKey)
      db.prepare('UPDATE clients SET pc_count = pc_count - 1 WHERE id = ?').run(client.id)
    })()
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('UNIQUE')) {
      // Concurrent activation — return the key that was just inserted
      const saved = db
        .prepare('SELECT license_key FROM activations WHERE hardware_id = ? AND client_id = ?')
        .get(hardwareId, client.id) as ActivationRow | undefined
      if (saved) return saved.license_key
    }
    throw err
  }

  return licenseKey
}
