# 域名标签功能 PRD

## 背景

域名管理需要给域名打业务标签（如：主力、出海、待出售），在新增/编辑时可填写，列表中带颜色展示。

## 需求

1. 新增/编辑/复制域名时可填写标签，多个标签用逗号分隔（兼容 `，` `、`）。
2. 列表（桌面表格 + 移动卡片）展示标签，按标签名自动配色。
3. 关键词搜索覆盖标签。
4. 详情弹窗、详情页展示标签。
5. 标签变更写入审计日志（activity_logs detail）。

## 设计决策

- **存储**：`domains.tags text not null default ''`，逗号拼接。应用模型 `Domain.tags: string[]`，表单值 `tags: string`。选 text 而非 text[]：PostgREST 可对 text 做 ilike 模糊搜索，与现有 keyword 搜索一致，且日后可 `string_to_array` 无损迁移。
- **配色**：`lib/domainTags.ts` 对标签名做字符串哈希，映射到固定 8 色调色板（sky/indigo/violet/fuchsia/pink/cyan/teal/orange，浅底+描边+深色文字，带 dark 变体）。避开状态徽标用的红/琥珀/绿。确定性输出，无 hydration 风险。不用内联 style（规范禁止 + Tailwind v4 需完整类名）。
- **解析规则**：分隔符 `,` `，` `、`；trim；去空；去重保序。单一纯函数 `parseDomainTags` 前后端共用。
- **上限**：单个标签 ≤ 20 字符，每域名 ≤ 20 个标签（Zod refine，中文提示）。
- **表单控件**：普通 Input + 下方实时彩色预览，不引入 tag-input 依赖。位置在「DNS 账号」与「备注」之间。
- **表格列**：可隐藏列「标签」放「备注」前，默认显示；每行最多显示 3 个，其余折叠 +N（Tooltip 展示）。无标签显示空。
- **列偏好迁移**：localStorage 旧列配置无 `tags` 时自动补上（后续用户可手动隐藏）。
- **不做**：按标签筛选、输入联想、自定义颜色、标签管理、通知带标签、批量打标签。

## 改动清单

| 层 | 文件 | 改动 |
|---|---|---|
| DB | `supabase/schema.sql`、`supabase/migrations/20261204100000_add_domain_tags.sql` | domains 加 tags 列（迁移需手动在 SQL Editor 执行） |
| 类型 | `types/domain.ts` | Domain.tags: string[]、FormValues.tags: string、Row.tags: string \| null |
| 工具 | `lib/domainTags.ts`（新增） | parseDomainTags / formatDomainTags / getTagColor / 上限常量 |
| Schema | `schemas/domainSchemas.ts` | tags 字段校验 + 默认 '' |
| 数据层 | `lib/data/domains.ts`、`lib/mappers/domain.ts`、`lib/mock/domains.ts` | payload 拼接、mapper 拆分、keyword 搜索含 tags、dashboard 显式列清单补 tags、mock 数据 |
| 表单 | `components/domains/DomainFormDialog.tsx` | 标签字段 + 预览 |
| 列表 | `domain-columns.ts`、`domain-cells.tsx`、`DomainTable.tsx`、`DomainCardList.tsx` | 列定义、TagBadge/DomainTagsCell、表格列、卡片行 |
| 联动 | `DomainsPageClient.tsx`、`DomainToolbar.tsx`、`app/(main)/domains/loading.tsx` | 列偏好迁移、搜索占位文案、骨架屏列 |
| 日志 | `lib/activity-log-detail.ts` | 标签字段描述符（display 用 `、` 连接） |
| 详情 | `DomainDetailsDialog.tsx`、`DomainDetailsPage.tsx` | 展示标签 |
| 测试 | `__tests__/lib/domain-tags.test.ts`（新增）；既有测试随类型补充 | 解析/拼接/取色稳定性 |

## 验收标准

1. `npm run lint`、`npm test`、`npm run build` 全绿。
2. 新增/编辑域名填 `主力， 出海、、出海` 保存后，读取为 `['主力', '出海']`。
3. 表格/卡片/详情中同名标签颜色一致且跨刷新稳定；暗色模式可读。
4. 关键词输入标签名能命中对应域名。
5. 编辑改标签后，审计日志 detail 中出现「标签」字段变化（before/after）。
6. 已有用户旧列偏好升级后默认可见「标签」列，其余列偏好保留。
7. 超上限（>20 个或单个 >20 字符）表单报中文错误，不提交。

## 上线注意

- 迁移自动化（任务中途追加）：`scripts/migrate.ts` + `schema_migrations` 记录表 + `00000000000000_baseline.sql` 基线 + Vercel `prebuild` 钩子。本地/Vercel 均通过 `npm run db:migrate`（构建钩子）按序应用 `supabase/migrations/`，未配 `DATABASE_URL` 时跳过。fork 用户配一个 `DATABASE_URL` 即可全自动建库升级。tags 列将在配置 `DATABASE_URL` 后首次执行迁移时自动补上，无需再进 SQL Editor。

## 追加决策（迁移自动化）

- 用户选择「脚本 + baseline」方案：baseline 为 schema.sql 冻结快照，新环境空库自动建全量表；已应用库幂等跳过并顺带补 tags
- baseline 一次写入后不回改，后续变更只加新迁移文件
- `vercel.json` 显式 `buildCommand: npm run build` 以保证 npm prebuild 钩子在 Vercel 构建中触发
