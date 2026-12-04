import 'server-only'

import { createHash, randomBytes } from 'node:crypto'
import { cookies, headers } from 'next/headers'

import { ACCESS_SESSION_COOKIE_NAME } from '@/lib/auth/access'
import { getPasskeySettings, isPasskeyEnabled } from '@/lib/data/passkeys'

const COOKIE_NAME = 'passkey-browser'

export function getPasskeyConfig() {
  const rpID = process.env.WEBAUTHN_RP_ID?.trim().toLowerCase()
  const origin = process.env.WEBAUTHN_ORIGIN?.trim()
  if (!rpID || !origin || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.ACCESS_KEY?.trim() || !process.env.ACCESS_SESSION_SIGNING_KEY?.trim()) return null
  try {
    const url = new URL(origin)
    const isLocalhost = rpID === 'localhost' && url.hostname === 'localhost' && process.env.NODE_ENV !== 'production'
    if (url.origin !== origin || (url.protocol !== 'https:' && !(isLocalhost && url.protocol === 'http:')) || (url.hostname !== rpID && !url.hostname.endsWith(`.${rpID}`)) || rpID.includes(':') || rpID.includes('/')) return null
    return { rpID, origin }
  } catch {
    return null
  }
}

export function requirePasskeyConfig() {
  const config = getPasskeyConfig()
  if (!config) throw new Error('Passkey 配置未就绪')
  return config
}

export async function requirePasskeyEnabled() {
  const config = requirePasskeyConfig()
  const settings = await getPasskeySettings()
  if (!settings.enabled) throw new Error('Passkey 未启用')
  return { ...config, generation: settings.generation }
}

// Read-only and fail-closed; no credentials or secrets are returned to the login page.
export async function isPasskeyLoginAvailable() {
  try {
    const config = getPasskeyConfig()
    if (!config) return false
    const requestHeaders = await headers()
    const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host')
    const protocol = requestHeaders.get('x-forwarded-proto') ?? (process.env.NODE_ENV === 'production' ? 'https' : 'http')
    return `${protocol}://${host}` === config.origin && await isPasskeyEnabled()
  } catch {
    return false
  }
}

export async function getPasskeyBrowserHash(create: boolean, bindSession = false) {
  const store = await cookies()
  let value = store.get(COOKIE_NAME)?.value
  if (create && (!value || !/^[A-Za-z0-9_-]{43}$/.test(value))) {
    value = randomBytes(32).toString('base64url')
    store.set(COOKIE_NAME, value, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 })
  }
  if (!value || !/^[A-Za-z0-9_-]{43}$/.test(value)) throw new Error('验证请求无效或已过期')
  const session = bindSession ? store.get(ACCESS_SESSION_COOKIE_NAME)?.value : ''
  if (bindSession && !session) throw new Error('无权限访问')
  return createHash('sha256').update(`${value}:${session ?? ''}`).digest('hex')
}
