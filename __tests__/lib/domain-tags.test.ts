import { describe, expect, it } from 'vitest'

import { formatDomainTags, getTagColor, MAX_DOMAIN_TAG_LENGTH, MAX_DOMAIN_TAGS, parseDomainTags, TAG_COLOR_CLASSES } from '@/lib/domainTags'

describe('parseDomainTags', () => {
  it('splits on fullwidth commas and enumeration commas', () => {
    expect(parseDomainTags('主力，出海、待出售')).toEqual(['主力', '出海', '待出售'])
    expect(parseDomainTags('a,b , c')).toEqual(['a', 'b', 'c'])
  })

  it('trims items, drops empties and dedupes keeping input order', () => {
    expect(parseDomainTags('  主力 ，,主力、 出海 ,,')).toEqual(['主力', '出海'])
    expect(parseDomainTags('，，、')).toEqual([])
    expect(parseDomainTags('')).toEqual([])
  })
})

describe('formatDomainTags', () => {
  it('joins normalized tags and round-trips through parseDomainTags', () => {
    const tags = ['主力', '出海']
    expect(formatDomainTags(tags)).toBe('主力,出海')
    expect(parseDomainTags(formatDomainTags(tags))).toEqual(tags)
    expect(formatDomainTags([])).toBe('')
  })
})

describe('getTagColor', () => {
  it('is stable for the same tag across calls', () => {
    expect(getTagColor('主力')).toBe(getTagColor('主力'))
    expect(getTagColor('production')).toBe(getTagColor('production'))
  })

  it('different tags can resolve to different palette entries and all stay in palette', () => {
    const sampleTags = ['主力', '出海', '待出售', '邮件', '历史', '测试', '生产', '活动', '备案', '优惠']
    for (const tag of sampleTags) {
      expect(TAG_COLOR_CLASSES).toContain(getTagColor(tag))
    }
    expect(new Set(sampleTags.map((tag) => getTagColor(tag))).size).toBeGreaterThan(1)
  })
})

describe('tag limits', () => {
  it('keeps documented constants', () => {
    expect(MAX_DOMAIN_TAGS).toBe(20)
    expect(MAX_DOMAIN_TAG_LENGTH).toBe(20)
  })

  it('zod schema rejects exceeding limits with chinese messages', async () => {
    const { domainSchema } = await import('@/schemas/domainSchemas')

    const tooMany = domainSchema.safeParse({ ...baseValidValues(), tags: Array.from({ length: 21 }, (_, i) => `标签${i}`).join(',') })
    expect(tooMany.success).toBe(false)
    if (!tooMany.success) {
      expect(tooMany.error.issues.some((issue) => issue.message.includes('每个域名最多 20 个标签'))).toBe(true)
    }

    const tooLong = domainSchema.safeParse({ ...baseValidValues(), tags: 'a'.repeat(21) })
    expect(tooLong.success).toBe(false)
    if (!tooLong.success) {
      expect(tooLong.error.issues.some((issue) => issue.message.includes('单个标签最多 20 个字符'))).toBe(true)
    }

    const valid = domainSchema.safeParse({ ...baseValidValues(), tags: '主力， 出海' })
    expect(valid.success).toBe(true)
    if (valid.success) {
      expect(valid.data.tags).toBe('主力， 出海')
    }
  })
})

function baseValidValues() {
  return {
    name: 'example.com',
    registrarAccountId: 'account-1',
    registrarSiteId: 'site-1',
    registrationDate: '2026-01-01',
    expiryDate: '2027-01-01',
    dnsAccountId: '',
    dnsSiteId: '',
    renewalDaysBeforeExpiry: '',
    isFree: 'true',
    currency: 'USD' as const,
    purchasePrice: '',
    renewalPrice: '',
    autoRenewal: 'false',
    remark: '',
    tags: '',
  }
}
