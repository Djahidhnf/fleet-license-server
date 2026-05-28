import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { activateClient, ActivationError } from '@/lib/activate'
import { checkRateLimit } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') ?? 'unknown'
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: 'Trop de tentatives. Réessayez dans 1 minute.' }, { status: 429 })
  }

  let body: { username?: unknown; password?: unknown; hardwareId?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 })
  }

  const { username, password, hardwareId } = body
  if (typeof username !== 'string' || typeof password !== 'string' || typeof hardwareId !== 'string') {
    return NextResponse.json({ error: 'Champs manquants' }, { status: 400 })
  }

  const privateKey = (process.env.PRIVATE_KEY ?? '').replace(/\\n/g, '\n')
  if (!privateKey) {
    return NextResponse.json({ error: 'Configuration serveur manquante' }, { status: 500 })
  }

  try {
    const licenseKey = await activateClient(getDb(), username, password, hardwareId, privateKey)
    return NextResponse.json({ licenseKey })
  } catch (err) {
    if (err instanceof ActivationError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error('Activate error:', err)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
