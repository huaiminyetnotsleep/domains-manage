import type { ComponentProps } from 'react'
import { Search } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type SearchInputProps = Omit<ComponentProps<typeof Input>, 'type'> & {
  wrapperClassName?: string
}

/**
 * 统一的搜索框组件，保持所有列表工具栏的图标对齐、圆角与间距一致。
 */
export function SearchInput({ wrapperClassName, className, ...props }: SearchInputProps) {
  return (
    <label className={cn('relative w-full max-w-sm min-w-0', wrapperClassName)}>
      <Search
        size={15}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
      />
      <Input className={cn('pl-9', className)} {...props} />
    </label>
  )
}
