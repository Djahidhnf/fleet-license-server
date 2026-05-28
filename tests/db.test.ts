import { describe, it, expect } from 'vitest'
import { createDb } from '../lib/db'

describe('createDb', () => {
  it('creates clients table', () => {
    const db = createDb(':memory:')
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='clients'").get()
    expect(row).toBeTruthy()
  })

  it('creates activations table', () => {
    const db = createDb(':memory:')
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='activations'").get()
    expect(row).toBeTruthy()
  })

  it('calling createDb twice does not throw', () => {
    expect(() => createDb(':memory:')).not.toThrow()
    expect(() => createDb(':memory:')).not.toThrow()
  })
})
