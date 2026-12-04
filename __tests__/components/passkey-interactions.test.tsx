import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LoginPageClient } from '@/components/login/LoginPageClient'
import { PasskeySettings } from '@/components/settings/PasskeySettings'

const mocks = vi.hoisted(() => ({
  supports: vi.fn(), authenticate: vi.fn(), register: vi.fn(), replace: vi.fn(),
  beginLogin: vi.fn(), finishLogin: vi.fn(), status: vi.fn(), toggle: vi.fn(),
  beginRegistration: vi.fn(), finishRegistration: vi.fn(), rename: vi.fn(), delete: vi.fn(),
  success: vi.fn(), error: vi.fn(),
}))

vi.mock('@simplewebauthn/browser', () => ({
  browserSupportsWebAuthn: mocks.supports, startAuthentication: mocks.authenticate, startRegistration: mocks.register,
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace }) }))
vi.mock('@/components/theme-toggle', () => ({ ThemeToggle: () => null }))
vi.mock('@/app/actions/auth', () => ({ loginWithAccessKeyAction: vi.fn() }))
vi.mock('@/app/actions/passkey', () => ({
  beginPasskeyLoginAction: mocks.beginLogin, finishPasskeyLoginAction: mocks.finishLogin,
  getPasskeyStatusAction: mocks.status, setPasskeyEnabledAction: mocks.toggle,
  beginPasskeyRegistrationAction: mocks.beginRegistration, finishPasskeyRegistrationAction: mocks.finishRegistration,
  renamePasskeyAction: mocks.rename, deletePasskeyAction: mocks.delete,
}))
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }))

const credential = { id: 'credential-1', name: '笔记本', createdAt: '2026-01-01T00:00:00Z', lastUsedAt: null }
const options = { challenge: 'challenge' }
const response = { id: 'credential' }

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  mocks.supports.mockReturnValue(true)
  mocks.status.mockResolvedValue({ enabled: true, configured: true, credentials: [credential] })
  mocks.beginLogin.mockResolvedValue(options)
  mocks.authenticate.mockResolvedValue(response)
  mocks.beginRegistration.mockResolvedValue(options)
  mocks.register.mockResolvedValue(response)
})

afterEach(cleanup)

describe('Passkey login', () => {
  it('only displays the login button when available', () => {
    const { rerender } = render(<LoginPageClient />)
    expect(screen.queryByRole('button', { name: '使用 Passkey 登录' })).not.toBeInTheDocument()
    rerender(<LoginPageClient passkeyAvailable />)
    expect(screen.getByRole('button', { name: '使用 Passkey 登录' })).toBeInTheDocument()
  })

  it('starts authentication and navigates after successful verification', async () => {
    const user = userEvent.setup()
    render(<LoginPageClient passkeyAvailable />)
    await user.click(screen.getByRole('button', { name: '使用 Passkey 登录' }))
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/dashboard'))
    expect(mocks.beginLogin).toHaveBeenCalledOnce()
    expect(mocks.authenticate).toHaveBeenCalledWith({ optionsJSON: options })
    expect(mocks.finishLogin).toHaveBeenCalledWith(response)
  })

  it('reports an unsupported browser without starting authentication', async () => {
    mocks.supports.mockReturnValue(false)
    const user = userEvent.setup()
    render(<LoginPageClient passkeyAvailable />)
    await user.click(screen.getByRole('button', { name: '使用 Passkey 登录' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('当前浏览器或环境不支持 Passkey')
    expect(mocks.beginLogin).not.toHaveBeenCalled()
    expect(mocks.replace).not.toHaveBeenCalled()
  })

  it('reports cancellation without completing login', async () => {
    mocks.authenticate.mockRejectedValue(Object.assign(new Error('cancelled'), { name: 'NotAllowedError' }))
    const user = userEvent.setup()
    render(<LoginPageClient passkeyAvailable />)
    await user.click(screen.getByRole('button', { name: '使用 Passkey 登录' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('操作已取消或验证超时')
    expect(mocks.finishLogin).not.toHaveBeenCalled()
    expect(mocks.replace).not.toHaveBeenCalled()
  })
})

describe('Passkey settings', () => {
  it('disables enabling when the service is not configured', async () => {
    mocks.status.mockResolvedValue({ enabled: false, configured: false, credentials: [] })
    render(<PasskeySettings />)
    expect(await screen.findByRole('switch', { name: 'Passkey 登录' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '登记 Passkey' })).toBeDisabled()
    expect(screen.getByText('Passkey 服务尚未配置，暂不能开启。')).toBeInTheDocument()
  })

  it.each([false, true])('requires an access key to change enabled state from %s', async (enabled) => {
    mocks.status.mockResolvedValue({ enabled, configured: true, credentials: [] })
    const user = userEvent.setup()
    render(<PasskeySettings />)
    await user.click(await screen.findByRole('switch', { name: 'Passkey 登录' }))
    const dialog = await screen.findByRole('dialog', { name: `${enabled ? '关闭' : '开启'} Passkey 登录` })
    const key = within(dialog).getByLabelText('访问秘钥')
    expect(key).toBeRequired()
    await user.click(within(dialog).getByRole('button', { name: '确认' }))
    expect(mocks.toggle).not.toHaveBeenCalled()
    await user.type(key, 'access-key')
    await user.click(within(dialog).getByRole('button', { name: '确认' }))
    await waitFor(() => expect(mocks.toggle).toHaveBeenCalledWith(!enabled, 'access-key'))
    await waitFor(() => expect(mocks.status).toHaveBeenCalledTimes(2))
  })

  it('cancels a settings change without calling the action', async () => {
    const user = userEvent.setup()
    render(<PasskeySettings />)
    await user.click(await screen.findByRole('switch', { name: 'Passkey 登录' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('访问秘钥'), 'access-key')
    await user.click(within(dialog).getByRole('button', { name: '取消' }))
    expect(mocks.toggle).not.toHaveBeenCalled()
    await user.click(screen.getByRole('switch', { name: 'Passkey 登录' }))
    expect(within(await screen.findByRole('dialog')).getByLabelText('访问秘钥')).toHaveValue('')
  })

  it('registers a credential using the access key and trimmed name', async () => {
    const user = userEvent.setup()
    render(<PasskeySettings />)
    await user.click(await screen.findByRole('button', { name: '登记 Passkey' }))
    const dialog = await screen.findByRole('dialog', { name: '登记 Passkey' })
    await user.type(within(dialog).getByLabelText('访问秘钥'), 'access-key')
    await user.type(within(dialog).getByLabelText('凭据名称'), ' laptop ')
    await user.click(within(dialog).getByRole('button', { name: '确认' }))
    await waitFor(() => expect(mocks.finishRegistration).toHaveBeenCalledWith(response, 'laptop'))
    expect(mocks.beginRegistration).toHaveBeenCalledWith('access-key')
    expect(mocks.register).toHaveBeenCalledWith({ optionsJSON: options })
  })

  it.each(['unsupported', 'cancelled'])('reports %s registration without finishing', async (scenario) => {
    if (scenario === 'unsupported') mocks.supports.mockReturnValue(false)
    else mocks.register.mockRejectedValue(Object.assign(new Error('cancelled'), { name: 'NotAllowedError' }))
    const user = userEvent.setup()
    render(<PasskeySettings />)
    await user.click(await screen.findByRole('button', { name: '登记 Passkey' }))
    const dialog = await screen.findByRole('dialog', { name: '登记 Passkey' })
    await user.type(within(dialog).getByLabelText('访问秘钥'), 'access-key')
    await user.type(within(dialog).getByLabelText('凭据名称'), 'laptop')
    await user.click(within(dialog).getByRole('button', { name: '确认' }))
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith(scenario === 'unsupported' ? expect.stringContaining('不支持 Passkey') : '操作已取消或验证超时'))
    expect(mocks.finishRegistration).not.toHaveBeenCalled()
    if (scenario === 'unsupported') expect(mocks.beginRegistration).not.toHaveBeenCalled()
  })

  it('limits credential names and exposes the credential in action labels', async () => {
    const user = userEvent.setup()
    render(<PasskeySettings />)
    expect(await screen.findByRole('button', { name: '重命名 笔记本，标识 credential-1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '删除 笔记本，标识 credential-1' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '登记 Passkey' }))
    const input = within(await screen.findByRole('dialog')).getByLabelText('凭据名称')
    expect(input).toHaveAttribute('maxLength', '80')
    await user.type(input, 'x'.repeat(81))
    expect(input).toHaveValue('x'.repeat(80))
  })

  it('reports successful mutation separately from refresh failure and retries', async () => {
    mocks.status.mockResolvedValueOnce({ enabled: true, configured: true, credentials: [credential] })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ enabled: false, configured: true, credentials: [credential] })
    const user = userEvent.setup()
    render(<PasskeySettings />)
    await user.click(await screen.findByRole('switch', { name: 'Passkey 登录' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('访问秘钥'), 'access-key')
    await user.click(within(dialog).getByRole('button', { name: '确认' }))
    expect(await screen.findByText(/操作已成功，但状态刷新失败/)).toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: 'Passkey 登录' })).not.toBeInTheDocument()
    expect(mocks.error).not.toHaveBeenCalled()
    expect(mocks.success).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: '重试' }))
    expect(await screen.findByRole('switch', { name: 'Passkey 登录' })).not.toBeChecked()
  })

  it('deletes only after confirmation, not after cancellation', async () => {
    const user = userEvent.setup()
    render(<PasskeySettings />)
    await user.click(await screen.findByRole('button', { name: '删除 笔记本，标识 credential-1' }))
    let dialog = await screen.findByRole('dialog', { name: '删除 Passkey' })
    expect(within(dialog).getByText(/确定删除“笔记本”/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: '取消' }))
    expect(mocks.delete).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: '删除 笔记本，标识 credential-1' }))
    dialog = await screen.findByRole('dialog', { name: '删除 Passkey' })
    await user.click(within(dialog).getByRole('button', { name: '确认' }))
    await waitFor(() => expect(mocks.delete).toHaveBeenCalledWith('credential-1'))
    await waitFor(() => expect(mocks.status).toHaveBeenCalledTimes(2))
  })
})
