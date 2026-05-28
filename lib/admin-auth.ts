import { NextRequest } from 'next/server'

export function isAdminAuthorized(req: NextRequest): boolean {
  const envSecret = process.env.ADMIN_SECRET
  if (!envSecret) return false
  const secret = req.headers.get('x-admin-secret')
  return secret !== null && secret === envSecret
}
