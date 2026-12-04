'use client'

import type { ReactNode } from 'react'
import { useEffect, useState, useTransition } from 'react'
import { ChevronLeft, LogOut, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'

import { logoutAction } from '@/app/actions/auth'
import { getPageMeta } from '@/components/layout/page-meta'
import { SidebarNav } from '@/components/layout/SidebarNav'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useSettingsStore } from '@/lib/stores/settings'
import { cn } from '@/lib/utils'

type AppShellProps = {
  children: ReactNode
  user: {
    displayName: string
    email: string
  }
}

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'app-shell-sidebar-collapsed'

export function AppShell({ children }: AppShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const pageMeta = getPageMeta(pathname)
  const projectTitles = useSettingsStore((s) => s.projectTitles)
  const [isPending, startTransition] = useTransition()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === 'undefined') {
      return false
    }

    const collapsed = document.documentElement.dataset.sidebarCollapsed === 'true'
      || window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true'
    document.documentElement.dataset.sidebarCollapsed = String(collapsed)
    return collapsed
  })

  useEffect(() => {
    document.documentElement.dataset.sidebarCollapsed = String(sidebarCollapsed)
    window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(sidebarCollapsed))
  }, [sidebarCollapsed])

  const toggleSidebarCollapsed = () => {
    const next = !sidebarCollapsed
    // 同一帧写入 DOM 属性，让 CSS 显隐与 React 状态同步生效，品牌文字随宽度动画延迟淡入而不是闪烁
    document.documentElement.dataset.sidebarCollapsed = String(next)
    setSidebarCollapsed(next)
  }

  const handleLogout = () => {
    startTransition(async () => {
      try {
        await logoutAction()
        setMobileNavOpen(false)
        router.replace('/login')
        router.refresh()
        toast.success('已退出登录')
      } catch (error) {
        toast.error(error instanceof Error ? error.message : '退出登录失败')
      }
    })
  }

  const brandMark = (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-background shadow-xs">
        <Image src={projectTitles.icon} alt="Logo" width={18} height={18} className="size-[18px]" />
      </div>
      <div className="app-shell-brand-text">
        <div className="truncate text-sm font-semibold leading-none tracking-tight">{projectTitles.title}</div>
        <p className="text-muted-foreground mt-1 truncate text-[11px] leading-none">{projectTitles.subtitle}</p>
      </div>
    </div>
  )

  return (
    <div className="bg-background text-foreground min-h-dvh">
      <aside
        className={cn(
          'app-shell-sidebar bg-sidebar/90 fixed inset-y-0 left-0 hidden flex-col border-r border-sidebar-border/75 backdrop-blur-xl transition-[width] duration-200 lg:flex',
          sidebarCollapsed ? 'w-20' : 'w-56',
        )}
      >
        <Link
          href="/dashboard"
          className={cn(
            'app-shell-sidebar-header flex h-14 shrink-0 items-center overflow-hidden border-b border-sidebar-border/75 transition-colors hover:bg-sidebar-accent/40',
            sidebarCollapsed ? 'justify-center px-0' : 'px-4',
          )}
        >
          {brandMark}
        </Link>
        <div className="min-h-0 flex-1 px-3 py-4">
          <SidebarNav collapsed={sidebarCollapsed} />
        </div>
      </aside>

      <main className={cn('app-shell-main transition-[padding] duration-200', sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-56')}>
        <header className="bg-background/85 sticky top-0 z-20 border-b border-border/75 backdrop-blur-xl">
          <div className="flex h-14 items-center justify-between gap-4 px-4 md:px-8">
            <div className="flex min-w-0 items-center gap-3.5">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="lg:hidden"
                onClick={() => setMobileNavOpen((open) => !open)}
                aria-label={mobileNavOpen ? '关闭菜单' : '打开菜单'}
                title={mobileNavOpen ? '关闭菜单' : '打开菜单'}
              >
                <Menu />
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="relative hidden lg:inline-flex"
                onClick={toggleSidebarCollapsed}
                aria-label={sidebarCollapsed ? '展开菜单' : '收起菜单'}
                title={sidebarCollapsed ? '展开菜单' : '收起菜单'}
              >
                <span className="app-shell-toggle-icon app-shell-toggle-icon-open absolute inset-0 flex items-center justify-center"><PanelLeftOpen /></span>
                <span className="app-shell-toggle-icon app-shell-toggle-icon-close absolute inset-0 flex items-center justify-center"><PanelLeftClose /></span>
              </Button>

              {pageMeta ? (
                <>
                  <div className="bg-border/80 hidden h-5 w-px shrink-0 sm:block" />
                  <div className="flex min-w-0 items-center gap-2.5">
                    {pageMeta.backHref ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        asChild
                        className="shrink-0 text-muted-foreground hover:text-foreground"
                        aria-label="返回上一级"
                        title="返回上一级"
                      >
                        <Link href={pageMeta.backHref}>
                          <ChevronLeft />
                        </Link>
                      </Button>
                    ) : null}
                    <div className="flex min-w-0 flex-col gap-1 py-0.5">
                      {pageMeta.backHref ? (
                        <div className="truncate text-sm font-semibold leading-tight tracking-tight">{pageMeta.title}</div>
                      ) : (
                        <h1 className="truncate text-sm font-semibold leading-tight tracking-tight">{pageMeta.title}</h1>
                      )}
                      {pageMeta.description ? (
                        <p className="text-muted-foreground/85 hidden truncate text-xs leading-tight sm:block">{pageMeta.description}</p>
                      ) : null}
                    </div>
                  </div>
                </>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle size="icon-sm" />
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="size-8 px-0 text-muted-foreground hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive sm:w-auto sm:px-3"
                      onClick={handleLogout}
                      disabled={isPending}
                      aria-label={isPending ? '退出中...' : '退出登录'}
                    >
                      <LogOut className="shrink-0 sm:hidden" />
                      <LogOut className="hidden shrink-0 sm:inline-block" data-icon="inline-start" />
                      <span className="hidden sm:inline">{isPending ? '退出中...' : '退出登录'}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="sm:hidden">
                    <p>{isPending ? '退出中...' : '退出登录'}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </header>

        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetContent side="left" className="bg-sidebar/95 w-72 gap-0 p-0 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:max-w-none">
            <SheetHeader className="sr-only">
              <SheetTitle>导航菜单</SheetTitle>
            </SheetHeader>
            <Link
              href="/dashboard"
              onClick={() => setMobileNavOpen(false)}
              className="flex h-14 shrink-0 items-center border-b border-sidebar-border/75 px-4 transition-colors hover:bg-sidebar-accent/40"
            >
              {brandMark}
            </Link>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
              <SidebarNav collapsed={false} onNavigate={() => setMobileNavOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>

        <div className="w-full px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8 md:py-6">{children}</div>
      </main>
    </div>
  )
}
