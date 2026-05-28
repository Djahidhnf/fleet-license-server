import forge from 'node-forge'
import crypto from 'crypto'

export function generateLicenseKey(hardwareId: string, privateKeyPem: string, clientId?: number): string {
  const privateKey = forge.pki.privateKeyFromPem(privateKeyPem)
  const seed = clientId !== undefined ? `${clientId}:${hardwareId}:lifetime` : hardwareId + 'lifetime'
  const payload = crypto.createHash('sha256').update(seed).digest('hex')
  const md = forge.md.sha256.create()
  md.update(payload, 'utf8')
  const signatureBytes = privateKey.sign(md)
  return 'FLEET-' + Buffer.from(signatureBytes, 'binary').toString('base64')
}
