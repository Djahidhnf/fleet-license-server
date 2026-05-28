import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { createClient, listClients } from '@/lib/admin'
import { isAdminAuthorized } from '@/lib/admin-auth'

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  return NextResponse.json(listClients(getDb()))
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  let body: { username?: unknown; password?: unknown; pcCount?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 })
  }

  const { username, password, pcCount } = body
  if (typeof username !== 'string' || typeof password !== 'string' || typeof pcCount !== 'number' || !Number.isInteger(pcCount) || pcCount < 1) {
    return NextResponse.json({ error: 'Champs manquants ou invalides' }, { status: 400 })
  }

  try {
    await createClient(getDb(), username, password, pcCount)
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('UNIQUE')) return NextResponse.json({ error: "Nom d'utilisateur déjà utilisé" }, { status: 409 })
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
