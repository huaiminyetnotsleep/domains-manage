'use client'

import { useId } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'

import { Card, CardContent } from '@/components/ui/card'
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { shortDayLabel } from '@/lib/date'

export function ExpiryTrendChart({
  data,
  title,
  color = 'var(--chart-1)',
}: {
  data: { name: string; value: number }[]
  title: string
  color?: string
}) {
  const gradientId = useId().replace(/:/g, '')
  const chartConfig = {
    value: {
      label: '数量',
      color,
    },
  } satisfies ChartConfig

  return (
    <Card className="py-4 sm:py-6">
      <CardContent className="px-4 sm:px-6">
        <div className="text-foreground mb-4 text-sm font-medium">{title}</div>
        <ChartContainer config={chartConfig} className="min-h-[220px] w-full md:min-h-[300px]">
          <AreaChart accessibilityLayer data={data}>
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor="var(--color-value)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-value)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value: string) => shortDayLabel(value)}
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(value) => typeof value === 'string' ? shortDayLabel(value) : value} />} />
            <Area type="monotone" dataKey="value" stroke="var(--color-value)" fill={`url(#${gradientId})`} strokeWidth={2} activeDot={{ r: 4, strokeWidth: 0 }} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
