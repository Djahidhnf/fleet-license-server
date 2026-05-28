import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { updatePcCount } from '@/lib/admin'
import { isAdminAuthorized } from '@/lib/admin-auth'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isAdminAuthorized(req)) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { id } = await params

  let body: { pcCount?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 })
  }

  const { pcCount } = body
  if (typeof pcCount !== 'number' || pcCount < 0) {
    return NextResponse.json({ error: 'pcCount doit être un nombre positif' }, { status: 400 })
  }

  const updated = updatePcCount(getDb(), Number(id), pcCount)
  if (!updated) return NextResponse.json({ error: 'Client introuvable' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
