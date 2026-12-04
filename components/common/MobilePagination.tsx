import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'

type MobilePaginationProps = {
  total: number
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function MobilePagination({ total, page, totalPages, onPageChange }: MobilePaginationProps) {
  if (totalPages <= 1) return null

  return (
    <div className="rounded-2xl border border-border/75 bg-card px-4 py-3 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground tabular-nums">
          第 <span className="font-medium text-foreground">{page}</span> / {totalPages} 页 · 共 {total} 条
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="size-4" data-icon="inline-start" />
            上一页
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            下一页
            <ChevronRight className="size-4" data-icon="inline-end" />
          </Button>
        </div>
      </div>
    </div>
  )
}
