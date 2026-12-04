import { cn } from '@/lib/utils'

type SummaryMetricProps = {
  label: string
  value: number | string
  variant?: 'card' | 'pill'
  className?: string
}

/**
 * 统一的顶部摘要指标展示组件（支持卡片与紧凑胶囊两种形态）。
 */
export function SummaryMetric({ label, value, variant = 'card', className }: SummaryMetricProps) {
  if (variant === 'pill') {
    return (
      <div
        className={cn(
          'flex items-center gap-1.5 rounded-xl border border-border/75 bg-muted/40 px-3 py-1.5 text-xs',
          className,
        )}
      >
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold text-foreground tabular-nums">{value}</span>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex items-center gap-2.5 rounded-2xl border border-border/75 bg-card px-4 py-3 shadow-xs transition-colors',
        className,
      )}
    >
      <div className="flex flex-col gap-0.5">
        <div className="text-xs font-medium text-muted-foreground">{label}</div>
        <div className="text-lg font-semibold tracking-tight text-foreground tabular-nums">{value}</div>
      </div>
    </div>
  )
}
