import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { resolveAccountDisplay, type AccountLookup } from '@/lib/account-display'
import { getTagColor } from '@/lib/domainTags'
import type { Site } from '@/types/site'

export function SiteLinkCell({ siteId, siteById }: { siteId: string | null; siteById: Map<string, Site> }) {
  const site = siteId ? siteById.get(siteId) : undefined
  if (!site) return <span className={siteId ? undefined : 'text-muted-foreground'}>{siteId ? '未知站点' : '未设置'}</span>
  if (site.websiteUrl) {
    return (
      <a href={site.websiteUrl} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-primary hover:underline">
        {site.name}
      </a>
    )
  }
  return site.name
}

export function AccountCell({ accountId, accountLookup }: { accountId: string | null; accountLookup: AccountLookup }) {
  if (!accountId) return <span className="text-muted-foreground">未设置</span>
  const { name, highlight, tooltip } = resolveAccountDisplay(accountId, accountLookup)
  if (highlight && tooltip) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="text-purple-700 dark:text-purple-400 cursor-default">{name}</span>
        </TooltipTrigger>
        <TooltipContent>
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    )
  }
  if (highlight) return <span className="text-purple-700 dark:text-purple-400">{name}</span>
  return <span className="text-muted-foreground">{name}</span>
}

export function TagBadge({ tag }: { tag: string }) {
  return <Badge variant="outline" className={getTagColor(tag)}>{tag}</Badge>
}

// 列表单元格中的标签组：默认最多展示 3 个，其余折叠为 +N 并通过 Tooltip 展示完整列表
export function DomainTagsCell({ tags, maxVisible = 3 }: { tags: string[]; maxVisible?: number }) {
  if (tags.length === 0) return null

  const visibleTags = tags.slice(0, maxVisible)
  const hiddenCount = tags.length - visibleTags.length

  return (
    <div className="flex flex-wrap items-center gap-1">
      {visibleTags.map((tag) => <TagBadge key={tag} tag={tag} />)}
      {hiddenCount > 0 && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="secondary" className="cursor-default text-xs tabular-nums">+{hiddenCount}</Badge>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-xs">
            <div className="flex flex-wrap gap-1">
              {tags.slice(maxVisible).map((tag) => <TagBadge key={tag} tag={tag} />)}
            </div>
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  )
}
