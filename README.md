# Domain Manage

基于 Next.js App Router + Supabase 的域名管理平台，用来统一管理域名、站点、账号、通知与到期巡检任务。

## 功能概览

- 域名管理：维护域名信息、子域名、注册/到期时间与关联站点
- 站点管理：维护站点分类、状态与常用站点
- 账号管理：维护账号信息、绑定站点与启用状态
- 监测看板：查看域名、站点、账号相关统计与图表
- 操作日志：记录登录和关键业务操作
- 任务执行：查看定时任务与手动任务执行记录
- 通知配置：支持 Telegram、Email、Webhook 通知与测试发送
- 访问控制：通过访问秘钥登录，服务端写入会话

## 技术栈

- Next.js App Router
- TypeScript
- Supabase
- React Hook Form
- Zod
- Recharts
- Tailwind CSS
- shadcn/ui

## 页面入口

- `/dashboard`：监测看板
- `/domains`：域名管理
- `/domains/[domainId]`：域名详情
- `/sites`：站点管理
- `/accounts`：账号管理
- `/accounts/[accountId]`：账号详情
- `/logs`：操作日志
- `/job-runs`：任务执行记录
- `/settings`：系统设置
- `/login`：登录页

说明：根路径 `/` 会重定向到 `/dashboard`。

## 页面功能说明

### 登录 (`/login`)

通过访问秘钥验证身份，支持密文/明文切换、记住秘钥自动填充。

![登录](docs/screenshots/login.png)

### 看板 (`/dashboard`)

统计卡片和图表展示域名、站点、账户全局数据，三个标签页切换，图表点击跳转到对应筛选列表。

![看板 - 域名监控](docs/screenshots/dashboard-domains.png)

![看板 - 账户监控](docs/screenshots/dashboard-accounts.png)

### 域名管理 (`/domains`)

集中管理域名注册信息、到期时间、DNS 归属和费用，支持子域名管理。状态自动推导，多维度筛选排序，批量操作。

![域名列表](docs/screenshots/domains-list.png)

![域名详情](docs/screenshots/domain-detail.png)

### 站点管理 (`/sites`)

维护第三方服务站点（注册商、DNS 等），表格/卡片双视图，常用站点收藏拖拽排序。

![站点管理](docs/screenshots/sites.png)

### 账户管理 (`/accounts`)

管理第三方平台账号及站点关联，账号标识与绑定邮箱分离，密码提示辅助记忆。

![账户列表](docs/screenshots/accounts-list.png)

![账号详情](docs/screenshots/account-detail.png)

### 设置与通知 (`/settings`)

配置项目品牌信息、通知偏好规则及三大通知通道（Telegram / Email / Webhook），均支持测试发送。

![系统设置](docs/screenshots/settings-notification.png)

### 操作记录 (`/logs`)

全平台操作审计追踪，按类别和时间筛选，编辑操作可查看字段变更前后对比。

![操作记录](docs/screenshots/logs.png)

### 任务执行记录 (`/job-runs`)

域名到期每日检查定时任务的执行历史，记录检查域名数和通知事件数，支持手动触发。

![任务执行](docs/screenshots/job-runs.png)

## 本地开发

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env.local`，并填写：

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ACCESS_KEY=
ACCESS_SESSION_SIGNING_KEY=
ACCESS_SESSION_MAX_AGE_SECONDS=28800
CRON_SECRET=
```

变量说明：

- `NEXT_PUBLIC_SUPABASE_URL`：Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`：Supabase 匿名密钥，仅客户端使用
- `SUPABASE_SERVICE_ROLE_KEY`：Supabase 服务端密钥，仅服务端使用
- `ACCESS_KEY`：登录访问秘钥
- `ACCESS_SESSION_SIGNING_KEY`：访问会话签名密钥，建议至少 32 位随机字符
- `ACCESS_SESSION_MAX_AGE_SECONDS`：访问会话有效期，默认 8 小时
- `CRON_SECRET`：Vercel Cron 调用 `/api/cron/*` 时的鉴权密钥

### 3. 初始化 Supabase

在 `.env.local` 中追加 `DATABASE_URL`（获取方式见 [获取 DATABASE_URL](#获取-database_url)），然后执行：

```bash
npm run db:migrate
```

迁移脚本会按序执行 `supabase/migrations/`（含 `00000000000000_baseline.sql` 全量建库基线），已应用的迁移自动跳过。

也可以不配 `DATABASE_URL`，改为在 Supabase SQL Editor 中手动执行 `supabase/schema.sql`。

### 4. 启动开发环境

```bash
npm run dev
```

## 获取 DATABASE_URL

`DATABASE_URL` 是数据库直连串，迁移脚本（本地 `npm run db:migrate` 与 Vercel 部署时的构建钩子）通过它连接数据库执行迁移。

获取步骤：

1. 打开 [supabase.com/dashboard](https://supabase.com/dashboard)，进入你的 Supabase 项目
2. 点击顶部栏的 **Connect** 按钮
3. 在连接信息中找到 **Transaction pooler**（端口 `6543`）一段，复制 URI，形如：

   ```text
   postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
   ```

4. 将 URI 中的密码占位（`<password>` 或 `YOUR-PASSWORD`）替换为数据库密码，即创建 Supabase 项目时设置的数据库密码
5. 忘记密码：Project Settings → Database → Reset database password 重置后，重新复制连接串

注意事项：

- **推荐 Transaction pooler 串（6543 端口）**：Supabase 直连串（`db.<project-ref>.supabase.co`，5432 端口）默认只有 IPv6 解析，Vercel 构建环境可能无法连接；pooler 域名同时支持 IPv4
- 该连接串包含数据库密码，只放在服务端环境（本地 `.env.local`、Vercel 环境变量）：不要加 `NEXT_PUBLIC_` 前缀，不要提交到仓库
- 未配置 `DATABASE_URL` 时迁移脚本自动跳过，构建不受影响

## 构建与检查

```bash
npm run lint
npm run build
```

## 定时任务

当前项目内置两个域名巡检 job：

- `domain-expiry-check`：保留按小时唤醒后再判断 `notifyTimezone + notifyHour` 的旧模式
- `domain-expiry-check-daily`：给 Vercel Cron 每天触发一次的日巡检模式

CLI 手动运行示例：

```bash
npm run job -- domain-expiry-check
npm run job -- domain-expiry-check-daily
```

手动触发来源也会记录到 `job_runs.trigger_source`。

## 部署到 Vercel

### 1. 创建 Supabase 项目

创建 Supabase 项目即可，无需手动建表：部署时会自动执行数据库迁移。

### 2. 在 Vercel 配置环境变量

至少配置以下变量：

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ACCESS_KEY`
- `ACCESS_SESSION_SIGNING_KEY`
- `ACCESS_SESSION_MAX_AGE_SECONDS`
- `CRON_SECRET`
- `DATABASE_URL`（获取方式见 [获取 DATABASE_URL](#获取-database_url)；部署时构建钩子自动执行 `supabase/migrations/` 迁移，未配置则跳过）

### Passkey 服务端配置

Passkey 默认关闭。部署和本地运行需 Node.js **22 或以上**（`@simplewebauthn/server` 14 的要求），执行全部数据库迁移，并设置服务端 `WEBAUTHN_RP_ID`（不含协议或端口的站点域名）和 `WEBAUTHN_ORIGIN`（精确的 HTTPS origin，包含非默认端口）。本地开发可使用 `localhost` 和 `http://localhost:3000`；生产环境必须 HTTPS。不要根据请求头动态配置 RP ID 或 origin；变更 RP ID 会导致旧凭据无法使用。确保 `SUPABASE_SERVICE_ROLE_KEY`、`ACCESS_KEY` 和会话签名密钥已配置；在设置页使用 ACCESS_KEY 启用，原访问密钥登录保留作为恢复方式。

登录验证完成以数据库 `complete_passkey_login` 成功为线性化点：此后关闭功能或删除凭据不会撤销已授权的登录或已有会话，cookie 实际写入可能稍后发生。挑战五分钟过期，在限速检查时清理；限速是数据库级全局固定窗口（登录请求每分钟 60 次、二次密钥验证每分钟 10 次），可被大量请求耗尽，生产部署仍应在可信边缘配置 IP 限速和监控。真实设备、部署 origin、数据库权限及并发行为需在目标环境验证。

### 3. 导入仓库并部署

将仓库连接到 Vercel 后直接部署即可。`vercel.json` 已将构建命令固定为 `npm run build`，构建前会自动执行数据库迁移；迁移失败时部署中止，线上保持旧版本。

### 4. 配置 Vercel Cron

仓库根目录已提供 `vercel.json`，当前配置如下：

- 路径：`/api/cron/domain-expiry-check-daily`
- 调度：`5 1 * * *`
- 语义：按 UTC 解释时，对应上海时间每天 09:05 触发一次

项目中的 cron 路由会校验 `Authorization: Bearer $CRON_SECRET`，因此需要在 Vercel 中同步配置 `CRON_SECRET`。

## 相关文件

- `vercel.json`：Vercel 构建命令与 Cron 配置
- `app/api/cron/domain-expiry-check-daily/route.ts`：Vercel 日巡检入口
- `app/api/cron/domain-expiry-check/route.ts`：兼容旧模式的 cron 入口
- `lib/jobs/domain-expiry-check.ts`：域名巡检业务核心
- `scripts/run-job.ts`：CLI job 入口
- `scripts/migrate.ts`：数据库迁移脚本（`npm run db:migrate`）
- `.env.example`：环境变量模板

## 说明

当前仅支持 Vercel 部署，其他平台暂未支持。