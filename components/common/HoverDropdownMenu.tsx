'use client'

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'

import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

// 悬停展开与收起的延迟（毫秒）；关闭延迟不大于打开延迟，保证鼠标沿操作列扫过时上一行的菜单先关、下一行的再开
const OPEN_DELAY = 120
const CLOSE_DELAY = 120

// 本次菜单是怎么打开的：hover=悬停展开、click=点击或键盘展开、pinned=悬停展开后又点击了触发按钮
type HoverMenuSession = 'hover' | 'click' | 'pinned'

type HoverMenuApi = {
  onTriggerPointerEnter: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onTriggerPointerLeave: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onTriggerPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onContentPointerEnter: (event: ReactPointerEvent<HTMLDivElement>) => void
  onContentPointerLeave: (event: ReactPointerEvent<HTMLDivElement>) => void
  onContentOpenAutoFocus: (event: Event) => void
  onContentCloseAutoFocus: (event: Event) => void
  rememberTriggerPointerDown: (nativeEvent: PointerEvent) => void
  isTriggerPointerDown: (nativeEvent: Event) => boolean
}

const HoverMenuContext = createContext<HoverMenuApi | null>(null)

type HoverDropdownMenuProps = Omit<ComponentProps<typeof DropdownMenu>, 'open' | 'defaultOpen' | 'onOpenChange' | 'modal'>

export function HoverDropdownMenu({ children, ...rootProps }: HoverDropdownMenuProps) {
  const [open, setOpen] = useState(false)
  const [session, setSession] = useState<HoverMenuSession | null>(null)
  // 定时回调里读不到最新 state，用 ref 记录当前值，保证延迟打开/关闭时判断不过期
  const openRef = useRef(false)
  const sessionRef = useRef<HoverMenuSession | null>(null)
  // 同一时刻最多只有一个待执行动作（延迟打开或延迟关闭）
  const timerRef = useRef<number | null>(null)
  // 最近一次触发按钮上的原生 pointerdown，用来在「点击外部关闭」时识别出触发按钮自身的按下
  const lastTriggerPointerDownRef = useRef<PointerEvent | null>(null)

  const applyOpen = (next: boolean) => {
    openRef.current = next
    setOpen(next)
  }

  const applySession = (next: HoverMenuSession | null) => {
    sessionRef.current = next
    setSession(next)
  }

  const clearPendingAction = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const scheduleOpen = () => {
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      applySession('hover')
      applyOpen(true)
    }, OPEN_DELAY)
  }

  const scheduleClose = () => {
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      applyOpen(false)
    }, CLOSE_DELAY)
  }

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
  }, [])

  const handleOpenChange = (next: boolean) => {
    clearPendingAction()
    // 只有 Radix 在关闭状态下主动要求打开（点击/键盘）才算 click 会话；已打开期间不改会话类型，避免 modal 变化导致菜单内容重挂
    if (next && !openRef.current) applySession('click')
    applyOpen(next)
  }

  const api: HoverMenuApi = {
    onTriggerPointerEnter: (event) => {
      if (event.pointerType === 'touch') return
      clearPendingAction()
      if (!openRef.current) scheduleOpen()
    },
    onTriggerPointerLeave: (event) => {
      if (event.pointerType === 'touch') return
      clearPendingAction()
      if (openRef.current && sessionRef.current === 'hover') scheduleClose()
    },
    onTriggerPointerDown: (event) => {
      clearPendingAction()
      // 悬停已展开时点击视为「固定」：拦截 Radix 的 toggle，避免习惯性再一点反而关掉；之后移开鼠标不再自动关闭
      if (openRef.current && sessionRef.current === 'hover') {
        event.preventDefault()
        applySession('pinned')
      }
    },
    onContentPointerEnter: (event) => {
      if (event.pointerType === 'touch') return
      // 从触发按钮移进菜单的路上，取消还没执行的延迟关闭
      clearPendingAction()
    },
    onContentPointerLeave: (event) => {
      if (event.pointerType === 'touch') return
      clearPendingAction()
      if (openRef.current && sessionRef.current === 'hover') scheduleClose()
    },
    onContentOpenAutoFocus: (event) => {
      // 悬停/固定会话只是路过，不把焦点移进菜单，避免打断用户正在输入的地方
      if (sessionRef.current === 'hover' || sessionRef.current === 'pinned') event.preventDefault()
    },
    onContentCloseAutoFocus: (event) => {
      // 悬停/固定会话关闭时也不让焦点跳回触发按钮
      if (sessionRef.current === 'hover' || sessionRef.current === 'pinned') event.preventDefault()
    },
    rememberTriggerPointerDown: (nativeEvent) => {
      lastTriggerPointerDownRef.current = nativeEvent
    },
    isTriggerPointerDown: (nativeEvent) => lastTriggerPointerDownRef.current === nativeEvent,
  }

  return (
    <HoverMenuContext.Provider value={api}>
      <DropdownMenu {...rootProps} modal={session === 'click'} open={open} onOpenChange={handleOpenChange}>
        {children}
      </DropdownMenu>
    </HoverMenuContext.Provider>
  )
}

type HoverDropdownMenuTriggerProps = ComponentProps<typeof DropdownMenuTrigger>

export function HoverDropdownMenuTrigger({ onPointerDown, onPointerEnter, onPointerLeave, ...triggerProps }: HoverDropdownMenuTriggerProps) {
  const menu = useContext(HoverMenuContext)
  return (
    <DropdownMenuTrigger
      {...triggerProps}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        menu?.rememberTriggerPointerDown(event.nativeEvent)
        menu?.onTriggerPointerDown(event)
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event)
        menu?.onTriggerPointerEnter(event)
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        menu?.onTriggerPointerLeave(event)
      }}
    />
  )
}

type HoverDropdownMenuContentProps = ComponentProps<typeof DropdownMenuContent>
// Radix 公开类型把 onOpenAutoFocus 划为内部私有属性，但运行时会透传给 FocusScope，这里补回精确类型
type DropdownMenuContentWithOpenFocusProps = HoverDropdownMenuContentProps & { onOpenAutoFocus?: (event: Event) => void }
const DropdownMenuContentWithOpenFocus = DropdownMenuContent as (props: DropdownMenuContentWithOpenFocusProps) => ReactNode

export function HoverDropdownMenuContent({ onPointerDownOutside, onPointerEnter, onPointerLeave, onOpenAutoFocus, onCloseAutoFocus, ...contentProps }: DropdownMenuContentWithOpenFocusProps) {
  const menu = useContext(HoverMenuContext)
  return (
    <DropdownMenuContentWithOpenFocus
      {...contentProps}
      onPointerDownOutside={(event) => {
        onPointerDownOutside?.(event)
        // pointerdown 落在触发按钮上时不算「点击外部」，否则悬停展开后点击固定会被当成外部点击关掉
        if (menu?.isTriggerPointerDown(event.detail.originalEvent)) event.preventDefault()
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event)
        menu?.onContentPointerEnter(event)
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        menu?.onContentPointerLeave(event)
      }}
      onOpenAutoFocus={(event) => {
        onOpenAutoFocus?.(event)
        menu?.onContentOpenAutoFocus(event)
      }}
      onCloseAutoFocus={(event) => {
        onCloseAutoFocus?.(event)
        menu?.onContentCloseAutoFocus(event)
      }}
    />
  )
}
