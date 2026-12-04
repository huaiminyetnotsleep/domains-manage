'use client'

import { Pie, PieChart } from 'recharts'

import { Card, CardContent } from '@/components/ui/card'
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'

import { getChartColor } from './chart-utils'

const SEMANTIC_SLICE_COLORS: Record<string, string> = {
  正常: 'var(--chart-status-normal, #3ba272)',
  即将到期: 'var(--chart-status-expiring, #fac858)',
  已过期: 'var(--chart-status-expired, #ee6666)',
  免费域名: 'var(--chart-4, #73c0de)',
  付费域名: 'var(--chart-1, #5470c6)',
}

export function PurposeChart({ data = [], title }: { data?: { name: string; value: number }[]; title: string }) {
  const chartData = data.map((item, i) => ({
    ...item,
    fill: SEMANTIC_SLICE_COLORS[item.name] ?? getChartColor(i),
  }))

  const chartConfig = Object.fromEntries(
    chartData.map((item) => [item.name, { label: item.name, color: item.fill }]),
  ) satisfies ChartConfig

  return (
    <Card className="py-4 sm:py-6">
      <CardContent className="px-4 sm:px-6">
        <div className="text-foreground mb-4 text-sm font-medium">{title}</div>
        <ChartContainer config={chartConfig} className="mx-auto min-h-[200px] md:min-h-[230px]">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
            <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={3} cornerRadius={4} />
          </PieChart>
        </ChartContainer>
        {chartData.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs">
            {chartData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5 text-muted-foreground">
                <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: item.fill }} />
                <span>{item.name}</span>
                <span className="font-medium text-foreground tabular-nums">{item.value}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
