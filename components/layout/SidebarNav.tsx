'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import type { NavItem } from '@/components/layout/nav-links'
import { navGroups, secondaryNavItems } from '@/components/layout/nav-links'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

type SidebarNavProps = {
  collapsed: boolean
  onNavigate?: () => void
}

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) {
    return pathname === href
  }

  return pathname === href || pathname.startsWith(`${href}/`)
}

function getNavItemClassName(collapsed: boolean, active: boolean) {
  return cn(
    'app-shell-nav-item group flex rounded-md py-2 text-sm font-medium transition-all duration-150',
    collapsed ? 'justify-center px-2' : 'items-center gap-2.5 px-3',
    active
      ? 'bg-primary/[0.08] text-foreground ring-1 ring-primary/10 dark:bg-primary/[0.12] dark:ring-primary/15'
      : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
  )
}

function SidebarNavRow({
  item,
  pathname,
  collapsed,
  onNavigate,
}: {
  item: NavItem
  pathname: string
  collapsed: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon
  const active = isActive(pathname, item.href, item.exact)
  const link = (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={getNavItemClassName(collapsed, active)}
      onClick={onNavigate}
    >
      <Icon
        size={16}
        className={cn(
          'shrink-0 transition-colors',
          active ? 'text-foreground' : 'text-muted-foreground group-hover:text-sidebar-foreground',
        )}
      />
      {!collapsed ? <span className="app-shell-nav-label min-w-0 flex-1 truncate text-left">{item.label}</span> : null}
    </Link>
  )

  return (
    <li>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{link}</TooltipTrigger>
          <TooltipContent side="right">
            <p>{item.label}</p>
          </TooltipContent>
        </Tooltip>
      ) : (
        link
      )}
    </li>
  )
}

export function SidebarNav({ collapsed, onNavigate }: SidebarNavProps) {
  const pathname = usePathname()

  return (
    <TooltipProvider>
      <nav className="flex h-full min-h-0 flex-col" aria-label="主导航">
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <div className="space-y-1.5">
            {navGroups.map((group, index) => (
              <section key={group.title}>
                {collapsed && index > 0 ? (
                  <div className="mx-2 my-2 border-t border-sidebar-border/70" />
                ) : null}

                {!collapsed ? (
                  <div className="text-muted-foreground px-2.5 pt-1 pb-2 text-[11px] font-medium tracking-[0.16em] uppercase">
                    {group.title}
                  </div>
                ) : null}

                <ul role="list" className="space-y-1">
                  {group.items.map((item) => (
                    <SidebarNavRow
                      key={item.href}
                      item={item}
                      pathname={pathname}
                      collapsed={collapsed}
                      onNavigate={onNavigate}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <section className="mt-4 shrink-0 border-t border-sidebar-border/75 pt-4">
          <ul role="list" className="space-y-1">
            {secondaryNavItems.map((item) => (
              <SidebarNavRow
                key={item.href}
                item={item}
                pathname={pathname}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        </section>
      </nav>
    </TooltipProvider>
  )
}
