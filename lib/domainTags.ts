export const MAX_DOMAIN_TAGS = 20
export const MAX_DOMAIN_TAG_LENGTH = 20

const DOMAIN_TAG_SEPARATORS = /[,，、]/

// 把逗号分隔的标签输入拆分为规范化标签：兼容中英文逗号/顿号，去空白项、去重、保持输入顺序
export function parseDomainTags(value: string): string[] {
  const tags: string[] = []

  for (const part of value.split(DOMAIN_TAG_SEPARATORS)) {
    const tag = part.trim()
    if (!tag || tags.includes(tag)) continue
    tags.push(tag)
  }

  return tags
}

// 规范化标签拼接为入库字符串（与数据库 tags 列的存储格式一一对应）
export function formatDomainTags(tags: string[]): string {
  return tags.join(',')
}

// 固定 8 色调色板：浅底 + 描边 + 深色文字，带暗色变体；避开状态徽标使用的红/琥珀/绿色系
export const TAG_COLOR_CLASSES = [
  'border-sky-500/15 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  'border-indigo-500/15 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  'border-violet-500/15 bg-violet-500/10 text-violet-700 dark:text-violet-300',
  'border-fuchsia-500/15 bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300',
  'border-pink-500/15 bg-pink-500/10 text-pink-700 dark:text-pink-300',
  'border-cyan-500/15 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  'border-teal-500/15 bg-teal-500/10 text-teal-700 dark:text-teal-300',
  'border-orange-500/15 bg-orange-500/10 text-orange-700 dark:text-orange-300',
] as const

// 按标签名稳定取色：同一标签在任何位置、任何一次渲染中颜色一致（纯字符串哈希，无随机数，SSR/hydration 安全）
export function getTagColor(tag: string) {
  let hash = 0

  for (let index = 0; index < tag.length; index += 1) {
    hash = (hash * 31 + tag.charCodeAt(index)) >>> 0
  }

  return TAG_COLOR_CLASSES[hash % TAG_COLOR_CLASSES.length]
}
