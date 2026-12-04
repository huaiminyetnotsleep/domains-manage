'use client'

import { useState } from 'react'
import { ChevronDown, Plus, RotateCcw, Settings2, SlidersHorizontal, Trash2 } from 'lucide-react'

import { RefreshButton } from '@/components/common/RefreshButton'
import { SearchInput } from '@/components/common/SearchInput'
import { DOMAIN_HIDEABLE_COLUMNS, type HideableDomainColumnKey } from '@/components/domains/domain-columns'
import { SearchableSelect } from '@/components/searchable-select'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { normalizeSuffixValue, type DomainSuffixOption } from '@/lib/domainSuffix'
import { cn } from '@/lib/utils'
import { DEFAULT_DOMAIN_SORT_BY, DEFAULT_DOMAIN_SORT_ORDER, type DomainFilters } from '@/types/domain'
import type { Site } from '@/types/site'

type DomainToolbarProps = {
  filters: DomainFilters
  keywordInput: string
  sites: Site[]
  suffixOptions: DomainSuffixOption[]
  selectedCount: number
  visibleColumns: HideableDomainColumnKey[]
  onKeywordChange: (keyword: string) => void
  onFiltersChange: (filters: DomainFilters) => void
  onToggleColumn: (column: HideableDomainColumnKey) => void
  onAdd: () => void
  refreshing?: boolean
  onRefresh: () => void
  onDeleteSelected: () => void
}

const statusOptions = [
  { label: '全部状态', value: 'all' },
  { label: '正常', value: 'normal' },
  { label: '即将到期', value: 'expiring' },
  { label: '已过期', value: 'expired' },
] as const

const sortByOptions = [
  { label: '创建时间', value: 'createdAt' },
  { label: '更新时间', value: 'updatedAt' },
  { label: '域名后缀', value: 'suffix' },
] as const

const sortOrderOptions = [
  { label: '降序', value: 'desc' },
  { label: '升序', value: 'asc' },
] as const

export function DomainToolbar({ filters, keywordInput, sites, suffixOptions, selectedCount, visibleColumns, onKeywordChange, onFiltersChange, onToggleColumn, onAdd, refreshing, onRefresh, onDeleteSelected }: DomainToolbarProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const activeFilterCount =
    (filters.suffix ? 1 : 0) +
    (filters.status !== 'all' ? 1 : 0) +
    (filters.registrarSiteId !== 'all' ? 1 : 0) +
    (filters.dnsSiteId !== 'all' ? 1 : 0) +
    (filters.sortBy !== DEFAULT_DOMAIN_SORT_BY || filters.sortOrder !== DEFAULT_DOMAIN_SORT_ORDER ? 1 : 0)

  const resetFilters = () => {
    onFiltersChange({
      ...filters,
      suffix: '',
      status: 'all',
      registrarSiteId: 'all',
      dnsSiteId: 'all',
      sortBy: DEFAULT_DOMAIN_SORT_BY,
      sortOrder: DEFAULT_DOMAIN_SORT_ORDER,
    })
  }

  const suffixSelect = (className: string) => (
    <SearchableSelect
      value={filters.suffix}
      onValueChange={(value) => onFiltersChange({ ...filters, suffix: value })}
      placeholder="全部后缀"
      searchPlaceholder="输入或选择后缀..."
      emptyText="未找到匹配后缀"
      className={className}
      allowCustomValue
      normalizeCustomValue={normalizeSuffixValue}
      formatCustomValueLabel={(value) => `使用后缀：${value}`}
      options={[
        { label: '全部后缀', value: '' },
        ...suffixOptions.map((option) => ({ label: `${option.value} (${option.count})`, value: option.value })),
      ]}
    />
  )

  const statusSelect = (className: string) => (
    <Select value={filters.status} onValueChange={(value) => onFiltersChange({ ...filters, status: value as DomainFilters['status'] })}>
      <SelectTrigger className={className}>
        <SelectValue placeholder="全部状态" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {statusOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectGroup>
      </SelectContent>
    </Select>
  )

  const registrarSelect = (className: string) => (
    <SearchableSelect
      value={filters.registrarSiteId}
      onValueChange={(value) => onFiltersChange({ ...filters, registrarSiteId: value })}
      placeholder="全部注册站点"
      searchPlaceholder="搜索注册站点..."
      className={className}
      options={[
        { label: '全部注册站点', value: 'all' },
        ...sites.map((site) => ({ label: site.name, value: site.id })),
      ]}
    />
  )

  const dnsSelect = (className: string) => (
    <SearchableSelect
      value={filters.dnsSiteId}
      onValueChange={(value) => onFiltersChange({ ...filters, dnsSiteId: value })}
      placeholder="全部 DNS 站点"
      searchPlaceholder="搜索 DNS 站点..."
      className={className}
      options={[
        { label: '全部 DNS 站点', value: 'all' },
        ...sites.map((site) => ({ label: site.name, value: site.id })),
      ]}
    />
  )

  const sortBySelect = (className: string) => (
    <Select value={filters.sortBy} onValueChange={(value) => onFiltersChange({ ...filters, sortBy: value as DomainFilters['sortBy'] })}>
      <SelectTrigger className={className}>
        <SelectValue placeholder="排序字段" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {sortByOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectGroup>
      </SelectContent>
    </Select>
  )

  const sortOrderSelect = (className: string) => (
    <Select value={filters.sortOrder} onValueChange={(value) => onFiltersChange({ ...filters, sortOrder: value as DomainFilters['sortOrder'] })}>
      <SelectTrigger className={className}>
        <SelectValue placeholder="排序方向" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {sortOrderOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectGroup>
      </SelectContent>
    </Select>
  )

  const columnsPopover = (
    <Tooltip>
      <Popover>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              aria-label="显示字段"
            >
              <Settings2 size={16} />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <PopoverContent align="end">
          <div className="space-y-3">
            <div>
              <div className="text-sm font-medium">选择显示字段</div>
              <p className="text-muted-foreground mt-1 text-xs">刷新页面后会保留你的选择</p>
            </div>
            <div className="space-y-2">
              {DOMAIN_HIDEABLE_COLUMNS.map((column) => {
                const checked = visibleColumns.includes(column.key)
                return (
                  <label key={column.key} className="flex items-center justify-between gap-3 rounded-xl border border-border/75 px-3 py-2 text-sm transition-colors hover:bg-muted/40">
                    <span>{column.label}</span>
                    <Checkbox checked={checked} aria-label={`切换显示字段 ${column.label}`} onCheckedChange={() => onToggleColumn(column.key)} />
                  </label>
                )
              })}
            </div>
          </div>
        </PopoverContent>
      </Popover>
      <TooltipContent>
        <p>显示字段</p>
      </TooltipContent>
    </Tooltip>
  )

  return (
    <TooltipProvider>
      <div className="space-y-2.5 md:space-y-3">
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <SearchInput
            wrapperClassName="min-w-0 flex-1 max-w-none md:max-w-[16rem] md:flex-none"
            value={keywordInput}
            onChange={(event) => onKeywordChange(event.target.value)}
            placeholder="搜索域名 / 标签 / 站点 / 账号"
          />
          <div className="hidden md:contents">
            {suffixSelect('w-[10rem]')}
            {statusSelect('w-[8rem]')}
            {registrarSelect('w-[11rem]')}
            {dnsSelect('w-[11rem]')}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 md:gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="hidden flex-wrap items-center gap-3 md:flex">
            {sortBySelect('w-[8rem]')}
            {sortOrderSelect('w-[7rem]')}
          </div>

          <div className="flex flex-wrap items-center gap-2 xl:justify-end">
            <Button
              type="button"
              variant={mobileFiltersOpen || activeFilterCount > 0 ? 'secondary' : 'outline'}
              size="sm"
              className="flex-1 justify-between md:hidden"
              onClick={() => setMobileFiltersOpen((open) => !open)}
              aria-expanded={mobileFiltersOpen}
            >
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal className="size-3.5" />
                <span>筛选与排序</span>
                {activeFilterCount > 0 ? (
                  <Badge variant="default" className="h-4 min-w-4 rounded-full px-1 text-[10px] leading-none">
                    {activeFilterCount}
                  </Badge>
                ) : null}
              </span>
              <ChevronDown className={cn('size-3.5 text-muted-foreground transition-transform duration-200', mobileFiltersOpen && 'rotate-180')} />
            </Button>
            {activeFilterCount > 0 ? (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="shrink-0 text-muted-foreground md:hidden">
                <RotateCcw className="size-3.5" data-icon="inline-start" />
                重置
              </Button>
            ) : null}
            {selectedCount > 0 ? (
              <>
                <Badge variant="secondary">已选 {selectedCount} 项</Badge>
                <Button variant="destructive" onClick={onDeleteSelected}><Trash2 data-icon="inline-start" />批量删除</Button>
              </>
            ) : null}
            {columnsPopover}
            <RefreshButton refreshing={refreshing} onClick={onRefresh} />
            <Button onClick={onAdd} aria-label="添加域名" className="px-3 md:px-4">
              <Plus className="shrink-0 sm:-ml-0.5" />
              <span className="hidden sm:inline">添加域名</span>
              <span className="sm:hidden">添加</span>
            </Button>
          </div>
        </div>

        {mobileFiltersOpen ? (
          <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-border/75 bg-card p-3 shadow-xs md:hidden">
            {suffixSelect('w-full')}
            {statusSelect('w-full')}
            {registrarSelect('w-full')}
            {dnsSelect('w-full')}
            {sortBySelect('w-full')}
            {sortOrderSelect('w-full')}
          </div>
        ) : null}
      </div>
    </TooltipProvider>
  )
}
