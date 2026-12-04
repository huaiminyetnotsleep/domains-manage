import type { ReactNode } from 'react'

import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type DataTableCardProps = {
  children: ReactNode
  footer?: ReactNode
  fillHeight?: boolean
  className?: string
}

/**
 * 统一的表格卡片容器，规范全站表格的圆角、边框、滚动区域与底部分页栏样式。
 */
export function DataTableCard({
  children,
  footer,
  fillHeight = true,
  className,
}: DataTableCardProps) {
  return (
    <Card
      className={cn(
        'flex flex-col gap-0 overflow-hidden p-0',
        fillHeight && 'min-h-0 flex-1',
        className,
      )}
    >
      <div
        className={cn(
          fillHeight &&
            'min-h-0 flex-1 [&>[data-slot=table-container]]:h-full [&>[data-slot=table-container]]:min-h-0 [&>[data-slot=table-container]]:overflow-auto',
        )}
      >
        {children}
      </div>
      {footer ? (
        <div className="shrink-0 border-t border-border/75 px-5 py-3">
          {footer}
        </div>
      ) : null}
    </Card>
  )
}
