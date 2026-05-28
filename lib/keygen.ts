import forge from 'node-forge'
import crypto from 'crypto'

export function generateLicenseKey(hardwareId: string, privateKeyPem: string): string {
  const privateKey = forge.pki.privateKeyFromPem(privateKeyPem)
  const payload = crypto.createHash('sha256').update(hardwareId + 'lifetime').digest('hex')
  const md = forge.md.sha256.create()
  md.update(payload, 'utf8')
  const signatureBytes = privateKey.sign(md)
  return 'FLEET-' + Buffer.from(signatureBytes, 'binary').toString('base64')
}
