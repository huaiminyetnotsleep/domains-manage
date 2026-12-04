export type PageMeta = {
  title: string
  description?: string
  backHref?: string
}

// 各路由在顶部 header 中展示的标题与说明，AppShell 通过 usePathname 查表渲染
const PAGE_META: Record<string, PageMeta> = {
  '/dashboard': {
    title: '监测看板',
    description: '全方位监控域名资产、解析站点与关联账户的运行状态与到期风险',
  },
  '/domains': {
    title: '域名管理',
    description: '管理与监控所有顶级域名资产、解析站点配置与证书有效期',
  },
  '/sites': {
    title: '站点管理',
    description: '统一管理域名注册站点与 DNS 托管站点，支持快速收藏与类别导航',
  },
  '/accounts': {
    title: '账号管理',
    description: '维护可复用的多站点登录凭据、密码提示与安全归档位置',
  },
  '/logs': {
    title: '操作日志',
    description: '记录管理员敏感行为、登录活动与核心资源变更审计追踪',
  },
  '/job-runs': {
    title: '任务执行',
    description: '监控后台定时到期检查任务状态、触发来源与执行日志追踪',
  },
  '/settings': {
    title: '系统设置',
    description: '管理项目品牌展示、系统级配置与多渠道监控提醒服务',
  },
}

// 详情页只展示静态标题与返回入口，动态名称仍由页面正文渲染
const DETAIL_PAGE_META: { prefix: string; meta: PageMeta }[] = [
  { prefix: '/domains/', meta: { title: '域名详情', backHref: '/domains' } },
  { prefix: '/accounts/', meta: { title: '账号详情', backHref: '/accounts' } },
]

export function getPageMeta(pathname: string): PageMeta | null {
  const exact = PAGE_META[pathname]
  if (exact) {
    return exact
  }

  return DETAIL_PAGE_META.find(({ prefix }) => pathname.startsWith(prefix))?.meta ?? null
}
