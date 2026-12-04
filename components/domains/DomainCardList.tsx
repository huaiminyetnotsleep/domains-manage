'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Copy, Eye, Link2, ListPlus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'

import { HoverDropdownMenu, HoverDropdownMenuContent, HoverDropdownMenuTrigger } from '@/components/common/HoverDropdownMenu'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { DEFAULT_VISIBLE_DOMAIN_COLUMNS, type HideableDomainColumnKey } from '@/components/domains/domain-columns'
import { SiteLinkCell, AccountCell, DomainTagsCell } from '@/components/domains/domain-cells'
import { TooltipProvider } from '@/components/ui/tooltip'
import { formatDate } from '@/lib/date'
import { cn } from '@/lib/utils'
import { getDomainStatus, getExpiryCountdownColor, getExpiryCountdownLabel, getStatusColor, getStatusLabel } from '@/lib/domainStatus'
import type { AccountLookup } from '@/lib/account-display'
import type { Domain } from '@/types/domain'
import type { Site } from '@/types/site'

type DomainCardListProps = {
  domains: Domain[]
  linkSites: Site[]
  visibleColumns: HideableDomainColumnKey[]
  accountLookup: AccountLookup
  expiryDays: number
  onViewDetail: (domain: Domain) => void
  onAddSubdomain: (domain: Domain) => void
  onEdit: (domain: Domain) => void
  onClone: (domain: Domain) => void
  onDelete: (domain: Domain) => void
}

export function DomainCardList({ domains, linkSites, visibleColumns = DEFAULT_VISIBLE_DOMAIN_COLUMNS, accountLookup, expiryDays, onViewDetail, onAddSubdomain, onEdit, onClone, onDelete }: DomainCardListProps) {
  const isVisible = (column: HideableDomainColumnKey) => visibleColumns.includes(column)
  const siteById = useMemo(() => new Map(linkSites.map((site) => [site.id, site])), [linkSites])

  return (
    <TooltipProvider>
      <div className="space-y-3">
        {domains.map((domain) => {
          const status = getDomainStatus(domain.expiryDate, expiryDays)
          const expiryCountdown = getExpiryCountdownLabel(domain.expiryDate)

          return (
            <div
              key={domain.id}
              onClick={() => onViewDetail(domain)}
              className="cursor-pointer space-y-3 rounded-2xl border border-border/75 bg-card p-4 shadow-xs transition-all duration-150 hover:border-border hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <Link
                      href={`/domains/${domain.id}`}
                      onClick={(event) => event.stopPropagation()}
                      className={cn(
                        'group/domain-link inline-flex max-w-full min-w-0 items-center gap-1.5 font-semibold underline decoration-dotted underline-offset-4 transition-colors hover:text-accent-brand hover:decoration-solid',
                        domain.isFree ? 'text-foreground' : 'text-warning-foreground dark:text-warning',
                      )}
                    >
                      <Link2 className="size-3.5 shrink-0 text-accent-brand group-hover/domain-link:text-accent-brand" aria-hidden="true" />
                      <span className="truncate">{domain.name}</span>
                    </Link>
                    {domain.subdomains.length > 0 && (
                      <Badge variant="secondary" className="shrink-0 text-xs tabular-nums">
                        {domain.subdomains.length} 子域
                      </Badge>
                    )}
                  </div>
                  {isVisible('status') && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={getStatusColor(status)} variant="outline">{getStatusLabel(status)}</Badge>
                      {isVisible('expiryDate') && expiryCountdown ? (
                        <span className={cn('text-xs font-medium tabular-nums', getExpiryCountdownColor(status))}>
                          {expiryCountdown}
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1" onClick={(event) => event.stopPropagation()}>
                  <Button variant="ghost" size="icon-sm" onClick={() => onEdit(domain)} aria-label={`编辑域名 ${domain.name}`}>
                    <Pencil size={14} />
                  </Button>
                  <HoverDropdownMenu>
                    <HoverDropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="更多操作">
                        <MoreHorizontal size={14} />
                      </Button>
                    </HoverDropdownMenuTrigger>
                    <HoverDropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onViewDetail(domain)}>
                        <Eye className="mr-2 size-4" />
                        查看详情
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onAddSubdomain(domain)}>
                        <ListPlus className="mr-2 size-4" />
                        新增子域名
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onClone(domain)}>
                        <Copy className="mr-2 size-4" />
                        复制域名
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(domain)}>
                        <Trash2 className="mr-2 size-4" />
                        删除
                      </DropdownMenuItem>
                    </HoverDropdownMenuContent>
                  </HoverDropdownMenu>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                {isVisible('expiryDate') && (
                  <div className="min-w-0">
                    <span className="text-xs text-muted-foreground">到期时间</span>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                      <span>{formatDate(domain.expiryDate)}</span>
                      {!isVisible('status') && expiryCountdown ? (
                        <span className={cn('text-xs font-medium', getExpiryCountdownColor(status))}>
                          {expiryCountdown}
                        </span>
                      ) : null}
                    </div>
                  </div>
                )}
                {isVisible('registrar') && (
                  <div className="min-w-0" onClick={(event) => event.stopPropagation()}>
                    <span className="text-xs text-muted-foreground">注册站点</span>
                    <div className="mt-0.5 truncate">
                      <SiteLinkCell siteId={domain.registrarSiteId} siteById={siteById} />
                    </div>
                  </div>
                )}
                {isVisible('registrarAccount') && (
                  <div className="min-w-0">
                    <span className="text-xs text-muted-foreground">注册账号</span>
                    <div className="mt-0.5 truncate">
                      <AccountCell accountId={domain.registrarAccountId} accountLookup={accountLookup} />
                    </div>
                  </div>
                )}
                {isVisible('dnsProvider') && (
                  <div className="min-w-0" onClick={(event) => event.stopPropagation()}>
                    <span className="text-xs text-muted-foreground">DNS 站点</span>
                    <div className="mt-0.5 truncate">
                      <SiteLinkCell siteId={domain.dnsSiteId} siteById={siteById} />
                    </div>
                  </div>
                )}
                {isVisible('dnsAccount') && (
                  <div className="min-w-0">
                    <span className="text-xs text-muted-foreground">DNS 账号</span>
                    <div className="mt-0.5 truncate">
                      <AccountCell accountId={domain.dnsAccountId} accountLookup={accountLookup} />
                    </div>
                  </div>
                )}
                {isVisible('tags') && domain.tags.length > 0 && (
                  <div className="col-span-2 min-w-0">
                    <span className="text-xs text-muted-foreground">标签</span>
                    <div className="mt-1">
                      <DomainTagsCell tags={domain.tags} />
                    </div>
                  </div>
                )}
                {isVisible('remark') && domain.remark && (
                  <div className="col-span-2 min-w-0">
                    <span className="text-xs text-muted-foreground">备注</span>
                    <div className="mt-0.5 break-words text-muted-foreground">{domain.remark}</div>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </TooltipProvider>
  )
}
