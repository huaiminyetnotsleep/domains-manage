'use client'

import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const THEME_OPTIONS = [
  { value: 'system', label: '自动', icon: Monitor },
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '暗黑', icon: Moon },
] as const

const emptySubscribe = () => () => {}

export function ThemeToggle({
  size = 'icon-sm',
}: {
  size?: 'icon-xs' | 'icon-sm' | 'icon'
}) {
  const { theme, setTheme } = useTheme()
  // 服务端渲染时 next-themes 的 theme 固定为默认值，挂载后才读取本地存储；
  // 用 useSyncExternalStore 检测挂载后再渲染选中图标，避免与服务端 HTML 不一致
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  )

  const selectedTheme = mounted ? (theme ?? 'system') : 'system'
  const selectedOption =
    THEME_OPTIONS.find((option) => option.value === selectedTheme) ?? THEME_OPTIONS[0]
  const SelectedIcon = selectedOption.icon

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size={size} aria-label={`主题模式：${selectedOption.label}`}>
          <SelectedIcon suppressHydrationWarning />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {THEME_OPTIONS.map((option) => {
          const OptionIcon = option.icon
          return (
            <DropdownMenuItem
              key={option.value}
              onClick={() => {
                setTheme(option.value)
              }}
            >
              <OptionIcon size={14} />
              <span>{option.label}</span>
              {option.value === selectedTheme && <Check size={14} className="ml-auto" />}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
