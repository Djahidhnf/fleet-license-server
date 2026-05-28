'use client'

import { useState } from 'react'

export default function ClientPortal() {
  const [username, setUsername]     = useState('')
  const [password, setPassword]     = useState('')
  const [hardwareId, setHardwareId] = useState('')
  const [licenseKey, setLicenseKey] = useState('')
  const [error, setError]           = useState('')
  const [loading, setLoading]       = useState(false)
  const [copied, setCopied]         = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setLicenseKey('')
    try {
      const res = await fetch('/api/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, hardwareId }),
      })
      const data = await res.json()
      if (!res.ok) setError(data.error ?? 'Activation échouée')
      else setLicenseKey(data.licenseKey)
    } catch {
      setError('Erreur réseau. Réessayez.')
    } finally {
      setLoading(false)
    }
  }

  function copyKey() {
    navigator.clipboard.writeText(licenseKey).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      setError('Impossible de copier automatiquement. Copiez la clé manuellement.')
    })
  }

  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5', padding: 24 }}>
      <div style={{ maxWidth: 440, width: '100%', background: '#fff', border: '1px solid #e0e0e0', borderRadius: 12, padding: 40 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Activation de licence</h1>
        <p style={{ color: '#666', fontSize: 14, marginBottom: 28 }}>
          Connectez-vous avec vos identifiants et entrez votre identifiant machine pour obtenir votre clé.
        </p>

        {licenseKey ? (
          <div>
            <p style={{ color: '#16a34a', fontWeight: 600, marginBottom: 12 }}>Activation réussie !</p>
            <p style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>
              Copiez cette clé et collez-la dans l&apos;application :
            </p>
            <code style={{ display: 'block', background: '#f5f5f5', border: '1px solid #e0e0e0', borderRadius: 6, padding: '10px 12px', fontSize: 11, wordBreak: 'break-all', marginBottom: 12 }}>
              {licenseKey}
            </code>
            <button onClick={copyKey} style={btnStyle}>
              {copied ? 'Copié !' : 'Copier la clé'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <Field label="Nom d'utilisateur" value={username} onChange={setUsername} />
            <Field label="Mot de passe" value={password} onChange={setPassword} type="password" />
            <Field
              label="Identifiant machine"
              value={hardwareId}
              onChange={setHardwareId}
              placeholder="Obtenu depuis l'application → écran d'activation"
            />
            {error && <p style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</p>}
            <button type="submit" disabled={loading || !username || !password || !hardwareId} style={btnStyle}>
              {loading ? 'Vérification…' : 'Obtenir la clé de licence'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}

function Field({ label, value, onChange, type = 'text', placeholder }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#555', marginBottom: 6 }}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ width: '100%', padding: '9px 12px', border: '1px solid #d0d0d0', borderRadius: 6, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
      />
    </div>
  )
}

const btnStyle: React.CSSProperties = {
  display: 'block', width: '100%', padding: '10px 16px', background: '#2563eb', color: '#fff',
  border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer',
}
