import { describe, it, expect, beforeAll } from 'vitest'
import forge from 'node-forge'
import crypto from 'crypto'
import { generateLicenseKey } from '../lib/keygen'

let privateKeyPem: string
let publicKeyPem: string

beforeAll(() => {
  const kp = forge.pki.rsa.generateKeyPair(1024)
  privateKeyPem = forge.pki.privateKeyToPem(kp.privateKey)
  publicKeyPem  = forge.pki.publicKeyToPem(kp.publicKey)
})

function verifyKey(licenseKey: string, hardwareId: string, pubPem: string): boolean {
  if (!licenseKey.startsWith('FLEET-')) return false
  try {
    const publicKey = forge.pki.publicKeyFromPem(pubPem)
    const payload = crypto.createHash('sha256').update(hardwareId + 'lifetime').digest('hex')
    const sigBytes = Buffer.from(licenseKey.slice(6), 'base64').toString('binary')
    const md = forge.md.sha256.create()
    md.update(payload, 'utf8')
    return publicKey.verify(md.digest().bytes(), sigBytes)
  } catch {
    return false
  }
}

describe('generateLicenseKey', () => {
  it('returns string starting with FLEET-', () => {
    expect(generateLicenseKey('hw123', privateKeyPem)).toMatch(/^FLEET-/)
  })

  it('generates a key verifiable with matching public key', () => {
    const hwId = 'a'.repeat(64)
    const key = generateLicenseKey(hwId, privateKeyPem)
    expect(verifyKey(key, hwId, publicKeyPem)).toBe(true)
  })

  it('does not verify with wrong hardware id', () => {
    const key = generateLicenseKey('hardware1', privateKeyPem)
    expect(verifyKey(key, 'hardware2', publicKeyPem)).toBe(false)
  })
})
