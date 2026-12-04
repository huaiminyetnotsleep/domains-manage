import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createSubdomainAction } from '@/app/actions/subdomains'
import { DomainsPageClient } from '@/components/domains/DomainsPageClient'
import { buildAccountLookup } from '@/lib/account-display'
import { mockDomains } from '@/lib/mock/domains'
import type { Domain } from '@/types/domain'

const { router, searchParams } = vi.hoisted(() => ({
  router: { refresh: vi.fn(), push: vi.fn(), replace: vi.fn() },
  searchParams: new URLSearchParams(),
}))
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/domains',
  useSearchParams: () => searchParams,
}))
vi.mock('@/app/actions/domains', () => ({ deleteDomainAction: vi.fn(), deleteDomainsAction: vi.fn() }))
vi.mock('@/app/actions/subdomains', () => ({
  createSubdomainAction: vi.fn(), deleteSubdomainAction: vi.fn(), updateSubdomainAction: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const domain: Domain = { ...mockDomains[0], id: 'domain-1' }

function stubMatchMedia(matches: boolean) {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
}

function page(items: Domain[] = [domain]) {
  return (
    <DomainsPageClient
      initialFilters={{ keyword: '', suffix: '', status: 'all', registrarSiteId: 'all', dnsSiteId: 'all', sortBy: 'createdAt', sortOrder: 'desc' }}
      paginatedDomains={{ items, page: 1, pageSize: 10, total: items.length, totalPages: 1 }}
      sites={[]}
      linkSites={[]}
      accounts={[]}
      accountLookup={buildAccountLookup([])}
      expiryDays={30}
      suffixOptions={[]}
    />
  )
}

// 打开某一行的「更多操作」菜单，点击「新增子域名」，返回弹窗
async function openAddSubdomainDialog(user: UserEvent, trigger: HTMLElement) {
  await user.click(trigger)
  const menu = await screen.findByRole('menu')
  expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['查看详情', '新增子域名', '复制域名', '删除'])
  await user.click(within(menu).getByRole('menuitem', { name: '新增子域名' }))
  return screen.findByRole('dialog', { name: '新增子域名' })
}

beforeEach(() => {
  vi.resetAllMocks()
  stubMatchMedia(true)
  // jsdom 环境没有 localStorage，列可见性持久化需要它
  vi.stubGlobal('localStorage', { getItem: vi.fn(() => null), setItem: vi.fn(), removeItem: vi.fn() })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('domain list add subdomain', () => {
  it('desktop table: opens the dialog showing the row domain', async () => {
    const user = userEvent.setup()
    render(page())

    const dialog = await openAddSubdomainDialog(user, screen.getByRole('button', { name: '更多操作 example.com' }))
    expect(within(dialog).getByText(`为 ${domain.name} 添加子域名，完善对应 IP、用途说明和备注。`)).toBeInTheDocument()
  })

  it('desktop table: restores focus to the row menu trigger after cancel', async () => {
    const user = userEvent.setup()
    render(page())
    const trigger = screen.getByRole('button', { name: '更多操作 example.com' })

    const dialog = await openAddSubdomainDialog(user, trigger)
    await user.click(within(dialog).getByRole('button', { name: '取消' }))
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('desktop table: saves with the row domain id', async () => {
    const user = userEvent.setup()
    vi.mocked(createSubdomainAction).mockResolvedValue(undefined)
    render(page())

    const dialog = await openAddSubdomainDialog(user, screen.getByRole('button', { name: '更多操作 example.com' }))
    await user.type(within(dialog).getByLabelText('子域名前缀'), 'api')
    await user.type(within(dialog).getByLabelText('用途说明'), 'API 服务')
    await user.click(within(dialog).getByRole('button', { name: '保存' }))

    await waitFor(() => expect(createSubdomainAction).toHaveBeenCalledTimes(1))
    expect(createSubdomainAction).toHaveBeenCalledWith('domain-1', expect.objectContaining({ subdomain: 'api', description: 'API 服务' }))
    expect(router.refresh).not.toHaveBeenCalled()
  })

  it('mobile cards: opens the dialog showing the row domain', async () => {
    stubMatchMedia(false)
    const user = userEvent.setup()
    render(page())

    const dialog = await openAddSubdomainDialog(user, screen.getByRole('button', { name: '更多操作' }))
    expect(within(dialog).getByText(`为 ${domain.name} 添加子域名，完善对应 IP、用途说明和备注。`)).toBeInTheDocument()
  })
})
