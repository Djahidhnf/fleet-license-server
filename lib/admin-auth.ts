import { NextRequest } from 'next/server'

export function isAdminAuthorized(req: NextRequest): boolean {
  const secret = req.headers.get('x-admin-secret')
  return secret !== null && secret === process.env.ADMIN_SECRET
}
