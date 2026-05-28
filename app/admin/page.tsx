'use client'

import { useState, useEffect, useCallback } from 'react'

type Client = { id: number; username: string; pc_count: number; created_at: number; activation_count: number }

export default function AdminPage() {
  const [secret, setSecret]       = useState('')
  const [authed, setAuthed]       = useState(false)
  const [clients, setClients]     = useState<Client[]>([])
  const [loading, setLoading]     = useState(false)
  const [authError, setAuthError] = useState('')

  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newPcCount, setNewPcCount]   = useState(1)
  const [creating, setCreating]       = useState(false)
  const [createError, setCreateError] = useState('')

  const fetchClients = useCallback(async (s: string) => {
    setLoading(true)
    setAuthError('')
    try {
      const res = await fetch('/api/admin/clients', { headers: { 'x-admin-secret': s } })
      if (res.status === 401) { setAuthError('Secret invalide'); setAuthed(false); return }
      setClients(await res.json())
      setAuthed(true)
    } catch {
      setAuthError('Erreur réseau')
    } finally {
      setLoading(false)
    }
  }, [])

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault()
    await fetchClients(secret)
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    setCreateError('')
    try {
      const res = await fetch('/api/admin/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
        body: JSON.stringify({ username: newUsername, password: newPassword, pcCount: newPcCount }),
      })
      if (!res.ok) {
        const d = await res.json()
        setCreateError(d.error ?? 'Erreur')
      } else {
        setNewUsername(''); setNewPassword(''); setNewPcCount(1)
        await fetchClients(secret)
      }
    } catch {
      setCreateError('Erreur réseau')
    } finally {
      setCreating(false)
    }
  }

  async function handleUpdatePcCount(clientId: number, count: number) {
    const res = await fetch(`/api/admin/clients/${clientId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
      body: JSON.stringify({ pcCount: count }),
    })
    if (!res.ok) {
      const d = await res.json().catch(() => ({})) as { error?: string }
      alert(d.error ?? 'Échec de la mise à jour')
    }
    await fetchClients(secret)
  }

  if (!authed) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5' }}>
        <form onSubmit={handleAuth} style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: 12, padding: 40, minWidth: 320 }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20 }}>Administration</h1>
          <label style={labelStyle}>Secret admin</label>
          <input type="password" value={secret} onChange={e => setSecret(e.target.value)}
            style={{ ...inputStyle, marginBottom: 12 }} />
          {authError && <p style={{ color: '#dc2626', fontSize: 13, marginBottom: 8 }}>{authError}</p>}
          <button type="submit" style={primaryBtn}>Connexion</button>
        </form>
      </main>
    )
  }

  return (
    <main style={{ maxWidth: 900, margin: '0 auto', padding: 32 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 32 }}>Gestion des licences</h1>

      <section style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: 10, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Nouveau client</h2>
        <form onSubmit={handleCreate} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: 160 }}>
            <label style={labelStyle}>Nom d&apos;utilisateur</label>
            <input style={inputStyle} value={newUsername} onChange={e => setNewUsername(e.target.value)} />
          </div>
          <div style={{ flex: 1, minWidth: 160 }}>
            <label style={labelStyle}>Mot de passe</label>
            <input style={inputStyle} type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
          </div>
          <div style={{ minWidth: 100 }}>
            <label style={labelStyle}>Postes PC</label>
            <input style={inputStyle} type="number" min={1} value={newPcCount} onChange={e => setNewPcCount(Number(e.target.value))} />
          </div>
          <button type="submit" disabled={creating || !newUsername || !newPassword}
            style={{ padding: '9px 20px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            {creating ? '…' : 'Créer'}
          </button>
        </form>
        {createError && <p style={{ color: '#dc2626', fontSize: 13, marginTop: 8 }}>{createError}</p>}
      </section>

      <section>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Clients ({clients.length})</h2>
        {loading ? <p>Chargement…</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', border: '1px solid #e0e0e0', borderRadius: 10, overflow: 'hidden' }}>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                {['Utilisateur', 'Postes restants', 'Activations', 'Créé le', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#555', borderBottom: '1px solid #e0e0e0' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clients.map(c => (
                <ClientRow key={c.id} client={c} onUpdate={handleUpdatePcCount} />
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  )
}

function ClientRow({ client, onUpdate }: { client: Client; onUpdate: (id: number, count: number) => void }) {
  const [editing, setEditing] = useState(false)
  const [count, setCount]     = useState(client.pc_count)

  useEffect(() => { setCount(client.pc_count) }, [client.pc_count])

  return (
    <tr style={{ borderBottom: '1px solid #f0f0f0' }}>
      <td style={cellStyle}>{client.username}</td>
      <td style={cellStyle}>
        {editing ? (
          <span style={{ display: 'flex', gap: 6 }}>
            <input type="number" min={0} value={count} onChange={e => setCount(Number(e.target.value))}
              style={{ width: 60, padding: '4px 8px', border: '1px solid #d0d0d0', borderRadius: 4 }} />
            <button onClick={() => { onUpdate(client.id, count); setEditing(false) }}
              style={{ padding: '4px 10px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>✓</button>
            <button onClick={() => { setCount(client.pc_count); setEditing(false) }}
              style={{ padding: '4px 10px', background: '#e5e7eb', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>✕</button>
          </span>
        ) : <span>{client.pc_count}</span>}
      </td>
      <td style={cellStyle}>{client.activation_count}</td>
      <td style={cellStyle}>{new Date(client.created_at * 1000).toLocaleDateString('fr-FR')}</td>
      <td style={cellStyle}>
        {!editing && (
          <button onClick={() => setEditing(true)}
            style={{ padding: '4px 10px', background: '#f3f4f6', border: '1px solid #e0e0e0', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>
            Modifier
          </button>
        )}
      </td>
    </tr>
  )
}

const labelStyle: React.CSSProperties = { display: 'block', fontSize: 12, fontWeight: 600, color: '#555', marginBottom: 5 }
const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #d0d0d0', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' }
const cellStyle:  React.CSSProperties = { padding: '12px 16px', fontSize: 14 }
const primaryBtn: React.CSSProperties = { width: '100%', padding: '10px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer' }
