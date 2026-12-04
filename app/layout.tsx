import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import './globals.css'
import { Toaster } from '@/components/ui/sonner'
import { ThemeProvider } from '@/components/theme-provider'
import { getProjectTitles } from '@/lib/data/settings'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'app-shell-sidebar-collapsed'

const sidebarStateScript = `(function(){try{var collapsed=window.localStorage.getItem('${SIDEBAR_COLLAPSED_STORAGE_KEY}')==='true';document.documentElement.dataset.sidebarCollapsed=collapsed?'true':'false';}catch(e){document.documentElement.dataset.sidebarCollapsed='false';}})();`
// 旧版本把“自动”存为 auto，现在交给 next-themes 管理，需迁移为 system；主题初始化由 ThemeProvider 注入的脚本完成
const legacyThemeModeScript = `(function(){try{if(window.localStorage.getItem('theme-mode')==='auto'){window.localStorage.setItem('theme-mode','system')}}catch(e){}})();`

const sidebarCollapsedStyle = `@media (min-width:1024px){html[data-sidebar-collapsed='true'] .app-shell-sidebar{width:5rem;}html[data-sidebar-collapsed='true'] .app-shell-main{padding-left:5rem;}html[data-sidebar-collapsed='true'] .app-shell-sidebar-header{justify-content:center;padding-left:0;padding-right:0;}html[data-sidebar-collapsed='true'] .app-shell-brand-text,html[data-sidebar-collapsed='true'] .app-shell-nav-group-title,html[data-sidebar-collapsed='true'] .app-shell-nav-label,html[data-sidebar-collapsed='true'] .app-shell-nav-meta{display:none;}html[data-sidebar-collapsed='true'] .app-shell-nav-item{justify-content:center;padding-left:.5rem;padding-right:.5rem;gap:0;}}`

export async function generateMetadata(): Promise<Metadata> {
  const { subtitle } = await getProjectTitles()
  return {
    title: subtitle,
    description: '域名管理与状态监测系统',
  }
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: sidebarStateScript }} />
        <script dangerouslySetInnerHTML={{ __html: legacyThemeModeScript }} />
        <style dangerouslySetInnerHTML={{ __html: sidebarCollapsedStyle }} />
      </head>
      <body>
        <ThemeProvider>
          {children}
          <Toaster position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  )
}
