# JomTrip · 朋友群旅行与假期规划日历

一个 Mobile-First（移动端优先）、极简干净的朋友群共享旅行与假期规划 Web App。

## 技术栈
- **Next.js (App Router)** + **TypeScript**
- **Tailwind CSS v4**
- **Lucide Icons** (`lucide-react`)
- **Supabase** (PostgreSQL + Realtime 实时同步)

## 快速启动（本地开发）

```bash
npm install
npm run dev
```

> 未配置 `.env.local` 时，应用会自动以「本地预览模式」运行（使用 `localStorage` 保存数据，内置马来西亚长周末示例数据）。

## 配置 Supabase 云端实时同步

### 1. 创建数据库表与开启 Realtime
打开你的 Supabase Dashboard -> **SQL Editor**，复制并运行 [`supabase/schema.sql`](./supabase/schema.sql) 中的全部 SQL 语句。

该脚本会创建：
- `friends`：朋友昵称与头像色
- `availabilities`：每日空闲状态（`available` / `maybe` / `unavailable`）
- `destinations`：想去的地方 / 活动与 RM 预算细分
- `destination_votes`：「我也想去」投票记录

并自动配置匿名读写 RLS 策略与开启 `supabase_realtime` 实时广播。

### 2. 配置 `.env.local`
复制 `.env.local.example` 为 `.env.local` 并填入 Supabase 项目凭证（可在 **Project Settings -> API** 获取）：

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

重启开发服务器后，顶部状态将自动切换为 **「实时同步」**。
