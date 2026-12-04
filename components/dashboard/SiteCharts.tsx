'use client'

import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'

import { Card, CardContent } from '@/components/ui/card'
import { type ChartConfig, ChartContainer } from '@/components/ui/chart'
import { createClickableTick, getScrollableChartMinWidth, SCROLLABLE_BAR_MAX_WIDTH, useUrlMap } from './chart-utils'

type SiteAccountData = { name: string; value: number; identifiers: string[]; websiteUrl: string | null }

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { payload: SiteAccountData }[] }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return (
    <div className="bg-popover/95 text-popover-foreground max-w-[calc(100vw-3rem)] rounded-xl border border-border/80 px-3 py-2 shadow-lg backdrop-blur-md">
      <div className="text-sm font-medium">{item.name}</div>
      <div className="text-muted-foreground mt-1 text-xs">账号总数：{item.value}</div>
      {item.identifiers.length > 0 && (
        <div className="mt-1.5 max-h-40 space-y-0.5 overflow-y-auto">
          {item.identifiers.map((id) => (
            <div key={id} className="text-xs">{id}</div>
          ))}
        </div>
      )}
    </div>
  )
}

export function SiteAccountChart({ data }: { data: SiteAccountData[] }) {
  const urlMap = useUrlMap(data)
  const chartConfig = {
    value: {
      label: '账号总数',
      color: 'var(--chart-1)',
    },
  } satisfies ChartConfig
  const minWidth = getScrollableChartMinWidth(data.length)

  return (
    <Card className="py-4 sm:py-6">
      <CardContent className="px-4 sm:px-6">
        <div className="text-foreground mb-4 text-sm font-medium">站点账号分布</div>
        <div className="overflow-x-auto pb-2">
          <ChartContainer config={chartConfig} className="h-[240px] min-h-[240px]" style={{ width: `max(100%, ${minWidth}px)` }}>
            <BarChart accessibilityLayer data={data} margin={{ top: 8, right: 12, left: 12, bottom: 16 }} barCategoryGap="20%">
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} height={52} tick={createClickableTick(urlMap, { truncateText: true, rotate: true })} />
              <YAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" fill="var(--color-value)" radius={[6, 6, 0, 0]} minPointSize={4} maxBarSize={SCROLLABLE_BAR_MAX_WIDTH} />
            </BarChart>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  )
}
