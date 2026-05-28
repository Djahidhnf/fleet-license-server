const store = new Map<string, number[]>()

export function checkRateLimit(key: string, limit = 10, windowMs = 60_000): boolean {
  const now = Date.now()
  const cutoff = now - windowMs
  const hits = (store.get(key) ?? []).filter(t => t > cutoff)
  if (hits.length >= limit) return false
  hits.push(now)
  store.set(key, hits)
  return true
}
