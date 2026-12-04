'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { after } from 'next/server'
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse } from '@simplewebauthn/server'
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server'
import { z } from 'zod'

import { verifyAccessKey } from '@/lib/auth/access'
import { createAccessSession, requireAccess } from '@/lib/auth/access-server'
import { getPasskeyBrowserHash, getPasskeyConfig, requirePasskeyConfig, requirePasskeyEnabled } from '@/lib/auth/passkey'
import { checkPasskeyRateLimit, completePasskeyLogin, completePasskeyRegistration, consumePasskeyChallenge, deletePasskey, findPasskey, isPasskeyEnabled, listPasskeys, renamePasskey, savePasskeyChallenge, setPasskeyEnabled } from '@/lib/data/passkeys'
import { tryEmitEvent } from '@/lib/events'
import { getActivityRequestContext } from '@/lib/events/helpers'

const nameSchema = z.string().trim().min(1).max(80)
const idSchema = z.string().uuid()
const keySchema = z.string().trim().min(1).max(1024)
const base64 = z.string().min(1).max(65536).regex(/^[A-Za-z0-9_-]+$/)
const registrationSchema = z.object({ id: base64, rawId: base64, type: z.literal('public-key'), clientExtensionResults: z.record(z.string(), z.unknown()), authenticatorAttachment: z.enum(['platform', 'cross-platform']).optional(), response: z.object({ clientDataJSON: base64, attestationObject: base64, authenticatorData: base64.optional(), publicKey: base64.optional(), publicKeyAlgorithm: z.number().optional(), transports: z.array(z.string().max(32)).max(16).optional() }) })
const authenticationSchema = z.object({ id: base64, rawId: base64, type: z.literal('public-key'), clientExtensionResults: z.record(z.string(), z.unknown()), authenticatorAttachment: z.enum(['platform', 'cross-platform']).optional(), response: z.object({ clientDataJSON: base64, authenticatorData: base64, signature: base64, userHandle: base64.optional() }) })

async function audit(action: 'login' | 'login_failed' | 'create' | 'update' | 'delete', summary: string, failed = false) {
  const requestContext = getActivityRequestContext(await headers())
  after(() => tryEmitEvent({ category: 'auth', action, resourceType: 'auth', resourceId: 'passkey', summary, requestContext, result: failed ? 'failure' : 'success', severity: failed ? 'critical' : 'info' }))
}

async function checkKey(key: string) {
  await checkPasskeyRateLimit('access_key')
  if (!(await verifyAccessKey(keySchema.parse(key)))) throw new Error('访问秘钥不正确')
}

export async function getPasskeyStatusAction() {
  await requireAccess()
  const [enabled, credentials] = await Promise.all([isPasskeyEnabled(), listPasskeys()])
  return { enabled, configured: !!getPasskeyConfig(), credentials: credentials.map(({ id, name, created_at, last_used_at }) => ({ id, name, createdAt: created_at, lastUsedAt: last_used_at })) }
}

export async function setPasskeyEnabledAction(enabled: boolean, accessKey: string) {
  await requireAccess()
  try {
    z.boolean().parse(enabled)
    await checkKey(accessKey)
    if (enabled) requirePasskeyConfig()
    await setPasskeyEnabled(enabled)
    await audit('update', enabled ? '启用 Passkey' : '关闭 Passkey')
    revalidatePath('/settings')
  } catch (error) {
    await audit('update', 'Passkey 设置失败', true)
    throw error
  }
}

export async function beginPasskeyRegistrationAction(accessKey: string) {
  await requireAccess()
  try {
    await checkKey(accessKey)
    const config = await requirePasskeyEnabled()
    const credentials = await listPasskeys()
    const options = await generateRegistrationOptions({ rpName: 'Domain Manager', rpID: config.rpID, userName: 'administrator', userID: new TextEncoder().encode('domain-manager-administrator'), timeout: 300000, attestationType: 'none', authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' }, excludeCredentials: credentials.map(({ credential_id, transports }) => ({ id: credential_id, transports })) })
    await savePasskeyChallenge(await getPasskeyBrowserHash(true, true), 'registration', options.challenge, config.generation)
    return options
  } catch (error) {
    await audit('create', 'Passkey 注册请求失败', true)
    throw error
  }
}

export async function finishPasskeyRegistrationAction(response: RegistrationResponseJSON, name: string) {
  await requireAccess()
  try {
    const config = await requirePasskeyEnabled()
    const challenge = await consumePasskeyChallenge(await getPasskeyBrowserHash(false, true), 'registration')
    const parsed = registrationSchema.parse(response)
    const result = await verifyRegistrationResponse({ response: parsed, expectedChallenge: challenge.challenge, expectedOrigin: config.origin, expectedRPID: config.rpID, requireUserVerification: true })
    if (!result.verified || !result.registrationInfo.userVerified) throw new Error('Passkey 验证失败')
    const credential = result.registrationInfo.credential
    await completePasskeyRegistration({ credentialId: credential.id, publicKey: Buffer.from(credential.publicKey).toString('base64url'), counter: credential.counter, transports: parsed.response.transports ?? [], name: nameSchema.parse(name), generation: challenge.generation })
    await audit('create', '注册 Passkey')
    revalidatePath('/settings')
  } catch (error) {
    await audit('create', 'Passkey 注册失败', true)
    throw error
  }
}

export async function renamePasskeyAction(id: string, name: string) {
  await requireAccess()
  try {
    await renamePasskey(idSchema.parse(id), nameSchema.parse(name))
    await audit('update', '重命名 Passkey')
    revalidatePath('/settings')
  } catch (error) { await audit('update', 'Passkey 重命名失败', true); throw error }
}

export async function deletePasskeyAction(id: string) {
  await requireAccess()
  try {
    await deletePasskey(idSchema.parse(id))
    await audit('delete', '删除 Passkey')
    revalidatePath('/settings')
  } catch (error) { await audit('delete', 'Passkey 删除失败', true); throw error }
}

export async function beginPasskeyLoginAction() {
  try {
    await checkPasskeyRateLimit('login')
    const config = await requirePasskeyEnabled()
    const options = await generateAuthenticationOptions({ rpID: config.rpID, userVerification: 'required', timeout: 300000 })
    await savePasskeyChallenge(await getPasskeyBrowserHash(true), 'authentication', options.challenge, config.generation)
    return options
  } catch (error) { await audit('login_failed', 'Passkey 登录请求失败', true); throw error }
}

export async function finishPasskeyLoginAction(response: AuthenticationResponseJSON) {
  try {
    const config = await requirePasskeyEnabled()
    const challenge = await consumePasskeyChallenge(await getPasskeyBrowserHash(false), 'authentication')
    const parsed = authenticationSchema.parse(response)
    const credential = await findPasskey(parsed.id)
    if (!credential) throw new Error('Passkey 登录失败')
    const result = await verifyAuthenticationResponse({ response: parsed, expectedChallenge: challenge.challenge, expectedOrigin: config.origin, expectedRPID: config.rpID, requireUserVerification: true, credential: { id: credential.credential_id, publicKey: new Uint8Array(Buffer.from(credential.public_key, 'base64url')), counter: credential.counter, transports: credential.transports } })
    if (!result.verified || !result.authenticationInfo.userVerified) throw new Error('Passkey 登录失败')
    await completePasskeyLogin(credential.credential_id, credential.counter, result.authenticationInfo.newCounter, challenge.generation)
    await createAccessSession()
    await audit('login', 'Passkey 登录成功')
  } catch (error) { await audit('login_failed', 'Passkey 登录失败', true); throw error }
}
