import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const paths = [
  'supabase/schema.sql',
  'supabase/migrations/20261204130000_fix_passkey_challenge_cleanup.sql',
]

describe('Passkey switch migration', () => {
  it.each(paths)('invalidates every challenge with an explicit predicate in %s', (path) => {
    const sql = readFileSync(resolve(process.cwd(), path), 'utf8')
    const definition = sql.match(/create or replace function public\.set_passkey_enabled\(p_enabled boolean\)[\s\S]*?end \$\$;/i)?.[0]
    expect(definition).toBeDefined()
    expect(definition).toMatch(/update public\.passkey_settings set enabled = p_enabled, generation = generation \+ 1 where id = true/i)
    expect(definition).toMatch(/delete from public\.passkey_challenges where browser_hash is not null;/i)
    expect(sql).toMatch(/grant execute on function public\.set_passkey_enabled\(boolean\) to service_role/i)
  })
})
