import 'server-only'

import { addMinutes } from 'date-fns'

import { createSupabaseAdminClient } from '@/lib/supabase/admin'

type CredentialRow = {
  id: string
  credential_id: string
  public_key: string
  counter: number
  transports: string[]
  name: string
  created_at: string
  last_used_at: string | null
}

type Purpose = 'registration' | 'authentication'

export async function checkPasskeyRateLimit(bucket: 'login' | 'access_key') {
  const { data, error } = await createSupabaseAdminClient().rpc('check_passkey_rate_limit', { p_bucket: bucket })
  if (error || data !== true) throw new Error('请求过于频繁，请稍后重试')
}

export async function getPasskeySettings(): Promise<{ enabled: boolean; generation: number }> {
  const { data, error } = await createSupabaseAdminClient().from('passkey_settings').select('enabled, generation').eq('id', true).single()
  if (error) throw new Error('无法读取 Passkey 设置')
  return { enabled: data.enabled === true, generation: data.generation }
}

export async function isPasskeyEnabled() {
  return (await getPasskeySettings()).enabled
}

export async function setPasskeyEnabled(enabled: boolean) {
  const { error } = await createSupabaseAdminClient().rpc('set_passkey_enabled', { p_enabled: enabled })
  if (error) throw new Error('无法更新 Passkey 设置')
}

export async function listPasskeys(): Promise<CredentialRow[]> {
  const { data, error } = await createSupabaseAdminClient().from('passkey_credentials').select('*').order('created_at')
  if (error) throw new Error('无法读取 Passkey')
  return data as CredentialRow[]
}

export async function findPasskey(credentialId: string): Promise<CredentialRow | null> {
  const { data, error } = await createSupabaseAdminClient().from('passkey_credentials').select('*').eq('credential_id', credentialId).maybeSingle()
  if (error) throw new Error('无法读取 Passkey')
  return data as CredentialRow | null
}

export async function savePasskeyChallenge(browserHash: string, purpose: Purpose, challenge: string, generation: number) {
  const { error } = await createSupabaseAdminClient().from('passkey_challenges').upsert({ browser_hash: browserHash, purpose, challenge, generation, expires_at: addMinutes(new Date(), 5).toISOString() })
  if (error) throw new Error('无法创建验证请求')
}

export async function consumePasskeyChallenge(browserHash: string, purpose: Purpose): Promise<{ challenge: string; generation: number }> {
  const { data, error } = await createSupabaseAdminClient().rpc('consume_passkey_challenge', { p_browser_hash: browserHash, p_purpose: purpose })
  if (error || !data || typeof data.challenge !== 'string' || !Number.isSafeInteger(data.generation)) throw new Error('验证请求无效或已过期')
  return { challenge: data.challenge, generation: data.generation }
}

export async function completePasskeyRegistration(input: { credentialId: string; publicKey: string; counter: number; transports: string[]; name: string; generation: number }) {
  const { data, error } = await createSupabaseAdminClient().rpc('complete_passkey_registration', {
    p_credential_id: input.credentialId, p_public_key: input.publicKey, p_counter: input.counter,
    p_transports: input.transports, p_name: input.name, p_generation: input.generation,
  })
  if (error || data !== true) throw new Error('无法注册 Passkey')
}

export async function completePasskeyLogin(credentialId: string, oldCounter: number, newCounter: number, generation: number) {
  const { data, error } = await createSupabaseAdminClient().rpc('complete_passkey_login', {
    p_credential_id: credentialId, p_old_counter: oldCounter, p_new_counter: newCounter, p_generation: generation,
  })
  if (error || data !== true) throw new Error('Passkey 登录失败')
}

export async function renamePasskey(id: string, name: string) {
  const { data, error } = await createSupabaseAdminClient().from('passkey_credentials').update({ name }).eq('id', id).select('id').maybeSingle()
  if (error || !data) throw new Error('无法重命名 Passkey')
}

export async function deletePasskey(id: string) {
  const { data, error } = await createSupabaseAdminClient().from('passkey_credentials').delete().eq('id', id).select('id').maybeSingle()
  if (error || !data) throw new Error('无法删除 Passkey')
}
