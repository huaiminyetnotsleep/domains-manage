'use client'

import { Pencil, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { Subdomain } from '@/types/domain'

type SubdomainCardListProps = {
  domainName: string
  subdomains: Subdomain[]
  onEdit: (subdomain: Subdomain) => void
  onDelete: (subdomain: Subdomain) => void
}

export function SubdomainCardList({ domainName, subdomains, onEdit, onDelete }: SubdomainCardListProps) {
  return (
    <div className="space-y-3">
      {subdomains.map((subdomain) => (
        <div key={subdomain.id} className="space-y-3 rounded-xl border border-border/75 bg-card p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-medium break-all">{`${subdomain.subdomain}.${domainName}`}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">{subdomain.subdomain}</div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button variant="ghost" size="icon-sm" onClick={() => onEdit(subdomain)} aria-label={`编辑子域名 ${subdomain.subdomain}`}>
                <Pencil size={14} />
              </Button>
              <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" onClick={() => onDelete(subdomain)} aria-label={`删除子域名 ${subdomain.subdomain}`}>
                <Trash2 size={14} />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
            <div className="min-w-0">
              <span className="text-xs text-muted-foreground">对应 IP</span>
              <div className="mt-0.5 break-all">{subdomain.ip || <span className="text-muted-foreground">—</span>}</div>
            </div>
            {subdomain.description && (
              <div className="min-w-0">
                <span className="text-xs text-muted-foreground">用途说明</span>
                <div className="mt-0.5 break-words">{subdomain.description}</div>
              </div>
            )}
            {subdomain.remark && (
              <div className="col-span-2 min-w-0">
                <span className="text-xs text-muted-foreground">备注</span>
                <div className="mt-0.5 break-words text-muted-foreground">{subdomain.remark}</div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
