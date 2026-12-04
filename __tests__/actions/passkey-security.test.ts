import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse } from '@simplewebauthn/server'

import { beginPasskeyLoginAction, beginPasskeyRegistrationAction, deletePasskeyAction, finishPasskeyLoginAction, finishPasskeyRegistrationAction, getPasskeyStatusAction, renamePasskeyAction, setPasskeyEnabledAction } from '@/app/actions/passkey'
import { verifyAccessKey } from '@/lib/auth/access'
import { createAccessSession, requireAccess } from '@/lib/auth/access-server'
import { getPasskeyBrowserHash, requirePasskeyEnabled } from '@/lib/auth/passkey'
import { completePasskeyLogin, completePasskeyRegistration, consumePasskeyChallenge, deletePasskey, findPasskey, renamePasskey, setPasskeyEnabled } from '@/lib/data/passkeys'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/headers', () => ({ headers: async () => new Headers({ origin: 'https://attacker.test' }) }))
vi.mock('next/server', () => ({ after: vi.fn() }))
vi.mock('@simplewebauthn/server', () => ({ generateAuthenticationOptions: vi.fn(), generateRegistrationOptions: vi.fn(), verifyRegistrationResponse: vi.fn(), verifyAuthenticationResponse: vi.fn() }))
vi.mock('@/lib/auth/access', () => ({ verifyAccessKey: vi.fn() }))
vi.mock('@/lib/auth/access-server', () => ({ requireAccess: vi.fn(), createAccessSession: vi.fn() }))
vi.mock('@/lib/auth/passkey', () => ({ getPasskeyBrowserHash: vi.fn(), requirePasskeyEnabled: vi.fn(), requirePasskeyConfig: vi.fn(), getPasskeyConfig: vi.fn() }))
vi.mock('@/lib/data/passkeys', () => ({ checkPasskeyRateLimit: vi.fn(), completePasskeyLogin: vi.fn(), completePasskeyRegistration: vi.fn(), consumePasskeyChallenge: vi.fn(), deletePasskey: vi.fn(), findPasskey: vi.fn(), isPasskeyEnabled: vi.fn(), listPasskeys: vi.fn().mockResolvedValue([]), renamePasskey: vi.fn(), savePasskeyChallenge: vi.fn(), setPasskeyEnabled: vi.fn() }))
vi.mock('@/lib/events', () => ({ tryEmitEvent: vi.fn() }))

const loginResponse = { id: 'YQ', rawId: 'YQ', type: 'public-key' as const, clientExtensionResults: {}, response: { clientDataJSON: 'YQ', authenticatorData: 'YQ', signature: 'YQ' } }
const registrationResponse = { id: 'YQ', rawId: 'YQ', type: 'public-key' as const, clientExtensionResults: {}, response: { clientDataJSON: 'YQ', attestationObject: 'YQ' } }
const credential = { id: 'id', credential_id: 'YQ', public_key: 'YQ', counter: 2, transports: [], name: 'key', created_at: '', last_used_at: null }
const authInfo = { credentialID: 'YQ', newCounter: 3, userVerified: true, credentialDeviceType: 'singleDevice' as const, credentialBackedUp: false, origin: 'https://example.test', rpID: 'example.test' }
const regInfo = { fmt: 'none' as const, aaguid: '00000000-0000-0000-0000-000000000000', credential: { id: 'YQ', publicKey: new Uint8Array([97]), counter: 0 }, credentialType: 'public-key' as const, attestationObject: new Uint8Array(), userVerified: true, credentialDeviceType: 'singleDevice' as const, credentialBackedUp: false, origin: 'https://example.test' }

describe('Passkey action security boundaries', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(requireAccess).mockReset()
    vi.mocked(requirePasskeyEnabled).mockReset().mockResolvedValue({ rpID: 'example.test', origin: 'https://example.test', generation: 7 })
    vi.mocked(verifyAccessKey).mockReset().mockResolvedValue(true)
    vi.mocked(getPasskeyBrowserHash).mockReset().mockResolvedValue('browser-hash')
    vi.mocked(consumePasskeyChallenge).mockReset().mockResolvedValue({ challenge: 'challenge', generation: 7 })
    vi.mocked(findPasskey).mockReset().mockResolvedValue(credential)
    vi.mocked(verifyAuthenticationResponse).mockReset().mockResolvedValue({ verified: true, authenticationInfo: authInfo })
    vi.mocked(verifyRegistrationResponse).mockReset().mockResolvedValue({ verified: true, registrationInfo: regInfo })
  })

  it('rejects unauthenticated management operations before side effects', async () => {
    vi.mocked(requireAccess).mockRejectedValue(new Error('unauthorized'))
    for (const action of [() => getPasskeyStatusAction(), () => setPasskeyEnabledAction(false, 'key'), () => beginPasskeyRegistrationAction('key'), () => finishPasskeyRegistrationAction(registrationResponse, 'key'), () => renamePasskeyAction('invalid', 'key'), () => deletePasskeyAction('invalid')]) {
      await expect(action()).rejects.toThrow('unauthorized')
    }
    expect(verifyAccessKey).not.toHaveBeenCalled()
    expect(consumePasskeyChallenge).not.toHaveBeenCalled()
    expect(setPasskeyEnabled).not.toHaveBeenCalled()
    expect(renamePasskey).not.toHaveBeenCalled()
    expect(deletePasskey).not.toHaveBeenCalled()
  })

  it('rejects incorrect access keys for setting and registration', async () => {
    vi.mocked(verifyAccessKey).mockResolvedValue(false)
    await expect(setPasskeyEnabledAction(false, 'wrong')).rejects.toThrow()
    await expect(beginPasskeyRegistrationAction('wrong')).rejects.toThrow()
    expect(setPasskeyEnabled).not.toHaveBeenCalled()
    expect(generateRegistrationOptions).not.toHaveBeenCalled()
  })

  it('rejects registration and login when disabled', async () => {
    vi.mocked(requirePasskeyEnabled).mockRejectedValue(new Error('disabled'))
    await expect(beginPasskeyRegistrationAction('key')).rejects.toThrow('disabled')
    await expect(finishPasskeyRegistrationAction(registrationResponse, 'key')).rejects.toThrow('disabled')
    await expect(beginPasskeyLoginAction()).rejects.toThrow('disabled')
    await expect(finishPasskeyLoginAction(loginResponse)).rejects.toThrow('disabled')
    expect(consumePasskeyChallenge).not.toHaveBeenCalled()
    expect(createAccessSession).not.toHaveBeenCalled()
  })

  it.each(['invalid', 'expired', 'consumed'])('rejects a %s challenge before verification', async (reason) => {
    vi.mocked(consumePasskeyChallenge).mockRejectedValue(new Error(reason))
    await expect(finishPasskeyRegistrationAction(registrationResponse, 'key')).rejects.toThrow(reason)
    await expect(finishPasskeyLoginAction(loginResponse)).rejects.toThrow(reason)
    expect(verifyRegistrationResponse).not.toHaveBeenCalled()
    expect(verifyAuthenticationResponse).not.toHaveBeenCalled()
    expect(completePasskeyRegistration).not.toHaveBeenCalled()
    expect(createAccessSession).not.toHaveBeenCalled()
  })

  it('consumes the challenge before verification and rejects a replay', async () => {
    vi.mocked(consumePasskeyChallenge).mockResolvedValueOnce({ challenge: 'challenge', generation: 7 }).mockRejectedValueOnce(new Error('consumed'))
    await finishPasskeyLoginAction(loginResponse)
    await expect(finishPasskeyLoginAction(loginResponse)).rejects.toThrow('consumed')
    expect(verifyAuthenticationResponse).toHaveBeenCalledOnce()
    expect(createAccessSession).toHaveBeenCalledOnce()
    expect(vi.mocked(consumePasskeyChallenge).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(verifyAuthenticationResponse).mock.invocationCallOrder[0])
  })

  it('requires a fixed origin, RP ID and user verification for registration', async () => {
    await finishPasskeyRegistrationAction(registrationResponse, 'my key')
    expect(consumePasskeyChallenge).toHaveBeenCalledWith('browser-hash', 'registration')
    expect(verifyRegistrationResponse).toHaveBeenCalledWith(expect.objectContaining({ expectedChallenge: 'challenge', expectedOrigin: 'https://example.test', expectedRPID: 'example.test', requireUserVerification: true }))
    expect(completePasskeyRegistration).toHaveBeenCalledWith(expect.objectContaining({ credentialId: 'YQ', name: 'my key', generation: 7 }))
  })

  it('requires a fixed origin, RP ID and user verification before login session creation', async () => {
    await finishPasskeyLoginAction(loginResponse)
    expect(consumePasskeyChallenge).toHaveBeenCalledWith('browser-hash', 'authentication')
    expect(verifyAuthenticationResponse).toHaveBeenCalledWith(expect.objectContaining({ expectedChallenge: 'challenge', expectedOrigin: 'https://example.test', expectedRPID: 'example.test', requireUserVerification: true }))
    expect(completePasskeyLogin).toHaveBeenCalledWith('YQ', 2, 3, 7)
    expect(createAccessSession).toHaveBeenCalledOnce()
    expect(vi.mocked(completePasskeyLogin).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(createAccessSession).mock.invocationCallOrder[0])
  })

  it('rejects unverified responses or missing user verification', async () => {
    vi.mocked(verifyRegistrationResponse).mockResolvedValue({ verified: true, registrationInfo: { ...regInfo, userVerified: false } })
    vi.mocked(verifyAuthenticationResponse).mockResolvedValue({ verified: true, authenticationInfo: { ...authInfo, userVerified: false } })
    await expect(finishPasskeyRegistrationAction(registrationResponse, 'key')).rejects.toThrow()
    await expect(finishPasskeyLoginAction(loginResponse)).rejects.toThrow()
    expect(completePasskeyRegistration).not.toHaveBeenCalled()
    expect(completePasskeyLogin).not.toHaveBeenCalled()
    expect(createAccessSession).not.toHaveBeenCalled()
  })

  it('does not create a session if verification or the counter update fails', async () => {
    vi.mocked(verifyAuthenticationResponse).mockRejectedValueOnce(new Error('verification failed'))
    await expect(finishPasskeyLoginAction(loginResponse)).rejects.toThrow('verification failed')
    vi.mocked(completePasskeyLogin).mockRejectedValueOnce(new Error('counter conflict'))
    await expect(finishPasskeyLoginAction(loginResponse)).rejects.toThrow('counter conflict')
    expect(createAccessSession).not.toHaveBeenCalled()
  })
})
