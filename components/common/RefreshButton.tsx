'use client'

import { RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

type RefreshButtonProps = {
  refreshing?: boolean
  disabled?: boolean
  onClick: () => void
  label?: string
  showLabel?: boolean
  responsiveLabel?: boolean
  className?: string
}

/**
 * 统一的列表/看板刷新按钮，确保所有页面保持一致的尺寸、边框与旋转加载反馈。
 */
export function RefreshButton({
  refreshing = false,
  disabled = false,
  onClick,
  label = '刷新',
  showLabel = false,
  responsiveLabel = false,
  className,
}: RefreshButtonProps) {
  const hasVisibleLabel = showLabel || responsiveLabel
  const button = (
    <Button
      type="button"
      variant="outline"
      size={hasVisibleLabel ? 'default' : 'icon'}
      onClick={onClick}
      disabled={disabled || refreshing}
      aria-label={label}
      className={cn(responsiveLabel && 'size-9 px-0 sm:w-auto sm:px-3', className)}
    >
      <RefreshCw
        className={cn(refreshing && 'animate-spin', responsiveLabel && 'sm:-ml-0.5')}
        data-icon={showLabel && !responsiveLabel ? 'inline-start' : undefined}
      />
      {responsiveLabel ? <span className="hidden sm:inline">{label}</span> : showLabel ? <span>{label}</span> : null}
    </Button>
  )

  if (showLabel && !responsiveLabel) {
    return button
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent className={cn(responsiveLabel && 'sm:hidden')}>
        <p>{label}</p>
      </TooltipContent>
    </Tooltip>
  )
}
