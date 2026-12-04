import { beforeEach, describe, expect, it, vi } from 'vitest'

import { beginPasskeyRegistrationAction, finishPasskeyLoginAction, getPasskeyStatusAction, setPasskeyEnabledAction } from '@/app/actions/passkey'
import { verifyAuthenticationResponse } from '@simplewebauthn/server'
import { verifyAccessKey } from '@/lib/auth/access'
import { createAccessSession, requireAccess } from '@/lib/auth/access-server'
import { getPasskeyBrowserHash, requirePasskeyEnabled } from '@/lib/auth/passkey'
import { checkPasskeyRateLimit, completePasskeyLogin, consumePasskeyChallenge, findPasskey, setPasskeyEnabled } from '@/lib/data/passkeys'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('next/server', () => ({ after: vi.fn() }))
vi.mock('@simplewebauthn/server', () => ({ generateAuthenticationOptions: vi.fn(), generateRegistrationOptions: vi.fn(), verifyRegistrationResponse: vi.fn(), verifyAuthenticationResponse: vi.fn() }))
vi.mock('@/lib/auth/access', () => ({ verifyAccessKey: vi.fn() }))
vi.mock('@/lib/auth/access-server', () => ({ requireAccess: vi.fn(), createAccessSession: vi.fn() }))
vi.mock('@/lib/auth/passkey', () => ({ getPasskeyBrowserHash: vi.fn(), requirePasskeyEnabled: vi.fn(), requirePasskeyConfig: vi.fn(), getPasskeyConfig: vi.fn() }))
vi.mock('@/lib/data/passkeys', () => ({ checkPasskeyRateLimit: vi.fn(), completePasskeyLogin: vi.fn(), completePasskeyRegistration: vi.fn(), consumePasskeyChallenge: vi.fn(), deletePasskey: vi.fn(), findPasskey: vi.fn(), isPasskeyEnabled: vi.fn(), listPasskeys: vi.fn(), renamePasskey: vi.fn(), savePasskeyChallenge: vi.fn(), setPasskeyEnabled: vi.fn() }))
vi.mock('@/lib/events', () => ({ tryEmitEvent: vi.fn() }))

const response = { id: 'YQ', rawId: 'YQ', type: 'public-key' as const, clientExtensionResults: {}, response: { clientDataJSON: 'YQ', authenticatorData: 'YQ', signature: 'YQ' } }

describe('Passkey server actions', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(requirePasskeyEnabled).mockResolvedValue({ rpID: 'example.test', origin: 'https://example.test', generation: 1 })
    vi.mocked(getPasskeyBrowserHash).mockResolvedValue('browser')
    vi.mocked(consumePasskeyChallenge).mockResolvedValue({ challenge: 'challenge', generation: 1 })
    vi.mocked(findPasskey).mockResolvedValue({ id: 'id', credential_id: 'YQ', public_key: 'YQ', counter: 0, transports: [], name: 'key', created_at: '', last_used_at: null })
  })
  it('protects status and registration with a session', async () => {
    vi.mocked(requireAccess).mockRejectedValue(new Error('unauthorized'))
    await expect(getPasskeyStatusAction()).rejects.toThrow('unauthorized')
    await expect(beginPasskeyRegistrationAction('key')).rejects.toThrow('unauthorized')
    expect(checkPasskeyRateLimit).not.toHaveBeenCalled()
  })
  it('rejects an incorrect access key', async () => {
    vi.mocked(verifyAccessKey).mockResolvedValue(false)
    await expect(setPasskeyEnabledAction(true, 'wrong')).rejects.toThrow()
    expect(setPasskeyEnabled).not.toHaveBeenCalled()
  })
  it('rejects disabled login before session creation', async () => {
    vi.mocked(requirePasskeyEnabled).mockRejectedValue(new Error('disabled'))
    await expect(finishPasskeyLoginAction(response)).rejects.toThrow('disabled')
    expect(createAccessSession).not.toHaveBeenCalled()
  })
  it.each(['origin', 'RP ID', 'UV'])('consumes challenge and refuses session on invalid %s', async () => {
    vi.mocked(verifyAuthenticationResponse).mockRejectedValue(new Error('verification failed'))
    await expect(finishPasskeyLoginAction(response)).rejects.toThrow()
    expect(consumePasskeyChallenge).toHaveBeenCalledOnce()
    expect(verifyAuthenticationResponse).toHaveBeenCalledWith(expect.objectContaining({ expectedOrigin: 'https://example.test', expectedRPID: 'example.test', requireUserVerification: true }))
    expect(createAccessSession).not.toHaveBeenCalled()
  })
  it('rejects replay without creating a session', async () => {
    vi.mocked(consumePasskeyChallenge).mockRejectedValue(new Error('consumed'))
    await expect(finishPasskeyLoginAction(response)).rejects.toThrow('consumed')
    expect(completePasskeyLogin).not.toHaveBeenCalled()
    expect(createAccessSession).not.toHaveBeenCalled()
  })
})
