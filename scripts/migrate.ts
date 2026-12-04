// 数据库迁移脚本：按文件名顺序执行 supabase/migrations/ 下未应用的 SQL，用 public.schema_migrations 记录进度。
// 用法：npm run db:migrate（Vercel 部署时通过 prebuild 钩子自动执行，见 vercel.json buildCommand）。
// 未配置 DATABASE_URL 时安全跳过：迁移自动化是可选能力，不影响未接入环境（如 fork 后想手动管库）的构建。

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { Client } from 'pg'

const MIGRATIONS_DIR = join(process.cwd(), 'supabase', 'migrations')

async function main() {
  const databaseUrl = process.env.DATABASE_URL

  if (!databaseUrl) {
    console.log('[db:migrate] 未配置 DATABASE_URL，跳过数据库迁移')
    return
  }

  const migrationFiles = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort()

  const client = new Client({ connectionString: databaseUrl })

  await client.connect()
  try {
    await client.query(`
      create table if not exists public.schema_migrations (
        version text primary key,
        applied_at timestamptz not null default timezone('utc', now())
      )
    `)

    const { rows } = await client.query<{ version: string }>('select version from public.schema_migrations')
    const appliedVersions = new Set(rows.map((row) => row.version))
    const pendingFiles = migrationFiles.filter((file) => !appliedVersions.has(file))

    if (pendingFiles.length === 0) {
      console.log(`[db:migrate] 已是最新：共 ${migrationFiles.length} 个迁移，已应用 ${appliedVersions.size} 个`)
      return
    }

    for (const file of pendingFiles) {
      const content = readFileSync(join(MIGRATIONS_DIR, file), 'utf8')

      try {
        await client.query('begin')
        // pg 简单查询协议支持一次执行多语句（含 $$ 函数体），整文件放同一事务，失败自动回滚
        await client.query(content)
        await client.query('insert into public.schema_migrations (version) values ($1) on conflict (version) do nothing', [file])
        await client.query('commit')
        console.log(`[db:migrate] ✓ 已应用 ${file}`)
      } catch (error) {
        await client.query('rollback')
        console.error(`[db:migrate] ✗ ${file} 执行失败，已回滚`)
        throw error
      }
    }

    console.log(`[db:migrate] 完成：本次应用 ${pendingFiles.length} 个迁移`)
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error('[db:migrate] 迁移失败：', error instanceof Error ? error.message : error)
  process.exit(1)
})
