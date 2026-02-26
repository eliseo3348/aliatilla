import { neon, type NeonQueryFunction } from "@neondatabase/serverless"

let _sql: NeonQueryFunction<false, false> | null = null

export function getDb(): NeonQueryFunction<false, false> | null {
  const url = process.env.DATABASE_URL
  if (!url) return null
  if (!_sql) {
    _sql = neon(url)
  }
  return _sql
}

export const isDbConfigured = Boolean(process.env.DATABASE_URL)
