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
    .prepare('SELECT license_key FROM activations WHERE hardware_id = ?')
    .get(hardwareId) as ActivationRow | undefined
  if (existing) return existing.license_key

  if (client.pc_count <= 0) throw new ActivationError(403, 'Aucun emplacement PC disponible')

  const licenseKey = generateLicenseKey(hardwareId, privateKeyPem)

  db.transaction(() => {
    db.prepare('INSERT INTO activations (client_id, hardware_id, license_key) VALUES (?, ?, ?)').run(client.id, hardwareId, licenseKey)
    db.prepare('UPDATE clients SET pc_count = pc_count - 1 WHERE id = ?').run(client.id)
  })()

  return licenseKey
}
