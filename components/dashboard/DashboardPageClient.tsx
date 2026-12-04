'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Globe, KeyRound, LayoutGrid, TriangleAlert } from 'lucide-react'

import { RefreshButton } from '@/components/common/RefreshButton'
import { AccountProviderChart, AccountSiteChart, AccountReuseChart, AccountRiskCard } from '@/components/dashboard/AccountCharts'
import { OverviewCharts } from '@/components/dashboard/OverviewCharts'
import { SiteAccountChart } from '@/components/dashboard/SiteCharts'

import { Card, CardContent } from '@/components/ui/card'
import { DomainStatsCards, AccountStatsCards, SiteStatsCards } from '@/components/dashboard/StatsCards'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TooltipProvider } from '@/components/ui/tooltip'
import { formatDate } from '@/lib/date'
import { useRefreshWithSpin } from '@/hooks/useRefreshWithSpin'
import type {
  AccountProviderDistributionItem,
  AccountReuseDistributionItem,
  DnsDistributionItem,
  DomainSuffixDistributionItem,
  InactiveAccountRiskItem,
  RegistrarDistributionItem,
  StaleAccountRiskItem,
} from '@/lib/dashboard'
import { isDashboardTab, parseDashboardTab } from '@/types/dashboard'
import type { Domain } from '@/types/domain'

type DashboardPageClientProps = {
  statistics: {
    total: number
    expiring: number
    expired: number
    newThisWeek: number
  }
  statusDistribution: { name: string; value: number }[]
  freePaidDistribution: { name: string; value: number }[]
  registrarDistribution: RegistrarDistributionItem[]
  dnsProviderDistribution: DnsDistributionItem[]
  suffixDistribution: DomainSuffixDistributionItem[]
  expiry30: { name: string; value: number }[]
  createdTrend: { name: string; value: number }[]
  upcomingRisk: Domain[]
  // 账户相关
  accountStatistics: {
    total: number
    active: number
    inactive: number
    newThisWeek: number
  }
  accountProviderDistribution: AccountProviderDistributionItem[]
  accountSiteDistribution: { name: string; value: number; siteNames: string[] }[]
  accountReuseDistribution: AccountReuseDistributionItem[]
  accountRisks: {
    inactiveWithDomains: InactiveAccountRiskItem[]
    staleAccounts: StaleAccountRiskItem[]
  }
  // 站点相关
  siteStatistics: {
    total: number
    active: number
    inactive: number
    categories: number
  }
  siteAccountCountDistribution: { name: string; value: number; identifiers: string[]; websiteUrl: string | null }[]
}

export function DashboardPageClient(props: DashboardPageClientProps) {
  const searchParams = useSearchParams()
  // 三个 tab 的数据已全部由服务端传入，本地切换即可，无需再触发服务端请求
  const [activeTab, setActiveTab] = useState(() => parseDashboardTab(searchParams.get('tab')))
  const { spinning, refresh } = useRefreshWithSpin()

  const handleTabChange = (nextTab: string) => {
    if (!isDashboardTab(nextTab) || nextTab === activeTab) return

    setActiveTab(nextTab)

    const params = new URLSearchParams(searchParams.toString())
    if (nextTab === 'domains') params.delete('tab')
    else params.set('tab', nextTab)

    const pathname = window.location.pathname
    window.history.replaceState(window.history.state, '', params.toString() ? `${pathname}?${params.toString()}` : pathname)
  }

  return (
    <TooltipProvider>
      <div className="space-y-4 sm:space-y-6">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <TabsList className="grid flex-1 grid-cols-3 sm:inline-flex sm:flex-none">
              <TabsTrigger value="domains" className="gap-1 px-2 text-xs sm:gap-1.5 sm:px-3 sm:text-sm">
                <Globe className="size-3.5 shrink-0 sm:size-4" data-icon="inline-start" />
                <span className="truncate">域名监控</span>
              </TabsTrigger>
              <TabsTrigger value="sites" className="gap-1 px-2 text-xs sm:gap-1.5 sm:px-3 sm:text-sm">
                <LayoutGrid className="size-3.5 shrink-0 sm:size-4" data-icon="inline-start" />
                <span className="truncate">站点监控</span>
              </TabsTrigger>
              <TabsTrigger value="accounts" className="gap-1 px-2 text-xs sm:gap-1.5 sm:px-3 sm:text-sm">
                <KeyRound className="size-3.5 shrink-0 sm:size-4" data-icon="inline-start" />
                <span className="truncate">账户监控</span>
              </TabsTrigger>
            </TabsList>
            <RefreshButton responsiveLabel label="刷新数据" refreshing={spinning} onClick={refresh} className="shrink-0" />
          </div>

          <TabsContent value="domains" className="mt-4 space-y-4 sm:mt-6 sm:space-y-6">
            <DomainStatsCards statistics={props.statistics} />

            <Card className="py-4 sm:py-6">
              <CardContent className="px-4 sm:px-6">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <TriangleAlert size={16} className="text-amber-600 dark:text-amber-300" />
                  近期风险提醒
                </div>
                {props.upcomingRisk.length ? (
                  <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:mt-4 sm:grid-cols-2 sm:gap-3 xl:grid-cols-5">
                    {props.upcomingRisk.map((domain) => (
                      <div key={domain.id} className="bg-amber-500/8 min-w-0 rounded-2xl border border-amber-500/15 p-3.5 sm:p-4">
                        <div className="font-medium break-all text-foreground">{domain.name}</div>
                        <div className="text-muted-foreground mt-1.5 text-xs sm:mt-2 sm:text-sm">到期：{formatDate(domain.expiryDate)}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-muted-foreground mt-3.5 text-sm sm:mt-4">暂无 7 天内到期域名。</div>
                )}
              </CardContent>
            </Card>

            <OverviewCharts
              statusDistribution={props.statusDistribution ?? []}
              freePaidDistribution={props.freePaidDistribution ?? []}
              registrarDistribution={props.registrarDistribution ?? []}
              dnsProviderDistribution={props.dnsProviderDistribution ?? []}
              suffixDistribution={props.suffixDistribution ?? []}
              expiry30={props.expiry30 ?? []}
              createdTrend={props.createdTrend ?? []}
            />
          </TabsContent>

          <TabsContent value="accounts" className="mt-4 space-y-4 sm:mt-6 sm:space-y-6">
            <AccountStatsCards statistics={props.accountStatistics} />

            <div className="grid gap-4 md:grid-cols-2 md:gap-6">
              <AccountProviderChart data={props.accountProviderDistribution} />
              <AccountReuseChart data={props.accountReuseDistribution} />
            </div>

            <AccountSiteChart data={props.accountSiteDistribution} />

            <AccountRiskCard inactiveWithDomains={props.accountRisks.inactiveWithDomains} staleAccounts={props.accountRisks.staleAccounts} />
          </TabsContent>

          <TabsContent value="sites" className="mt-4 space-y-4 sm:mt-6 sm:space-y-6">
            <SiteStatsCards statistics={props.siteStatistics} />

            <SiteAccountChart data={props.siteAccountCountDistribution} />
          </TabsContent>
        </Tabs>
      </div>
    </TooltipProvider>
  )
}
