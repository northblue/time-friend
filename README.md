# Time Friend

Time Friend 是个人时间管理与信息归纳应用，涵盖 Todo、短期与长期目标、零碎信息收集，以及影单和书单。

技术路线：Next.js 16 App Router、React、TypeScript、Tailwind CSS，通过 OpenNext 部署到 Cloudflare Workers。已完成基础页面、Prisma 7、本地 D1、登录与会话；R2 绑定已配置，管理员后台及实际文件功能待实现。

## Local development

Run commands from this directory:

```bash
npm ci
npm run setup:local
npm run db:generate
npm run db:migrate:local
npm run account:create:local
npm run dev
```

Checks: `npm run lint`, `npm run typecheck`, `npm run build`.
Workers build: `npm run cf:build`. Local Workers preview: `npm run preview`.

Database integration check: `npm run db:smoke` (Node.js 24 recommended). It launches a local test Worker, creates temporary records, verifies Prisma reads and writes, then removes its records. Apply local migrations first. The test does not verify authentication; account isolation must also be enforced in application services when login is implemented.

Prisma schema is in `prisma/schema.prisma`; versioned SQL is in `prisma/migrations/`. Generate migration SQL with `prisma migrate diff`, review it, and apply through Wrangler. Do not use `prisma migrate dev` against D1. The tooling SQLite URL is not the runtime database; runtime requests use the `DB` binding. The D1 adapter does not provide Prisma transaction guarantees, so multi-step operations require explicit failure handling.

Production uses independent D1 and R2 resources configured in `wrangler.jsonc`. Local commands use `wrangler.local.jsonc` and local storage.

## Goals and calendar

Use **Create goal** to add a short-term or long-term goal, then add milestones on its detail page. Milestones can optionally be planned for a date; completing or undoing a milestone updates the goal's progress.

Goal creation, milestone addition and status updates use asynchronous form submissions with saving/error feedback and Next.js partial updates. Form data is retained on errors. Native POST remains available if JavaScript is unavailable.

The home calendar displays planned and completed to-dos and milestones, counting linked items once. Click a date, use **Today**, or **Jump to a day** to inspect its records. Daily URLs can be bookmarked. The calendar defaults to Australia/Sydney and can display UTC; this preference currently applies to the view only. Undoing a milestone removes its completion record. This is not a separate daily journal.

Run `node --experimental-strip-types --test tests/calendar.test.mjs` for date boundary tests. The `auth:http` integration check also covers goal writes, AJAX responses, persistence and cross-user protection.

## Authentication

Sign in with an emailed six-digit verification code, sent through Resend. Codes expire after 10 minutes, are single-use, and lock after five failed attempts. Sending is limited per email (60-second cooldown, five per hour), with additional IP-based limits. Code storage uses keyed HMAC digests, not plaintext.

Only existing active accounts can sign in; public registration remains disabled. Existing user IDs, roles, goals and to-dos are preserved. Password login endpoints are disabled. On the first verified OTP login, Better Auth marks an unverified email verified and revokes its previous unproven account links/sessions.

Configure `RESEND_API_KEY` as a Worker secret and `RESEND_FROM_EMAIL` as the sender. The default `onboarding@resend.dev` sender is intended for testing and restricts recipients; use a verified sender domain before inviting other users. Local development uses ignored `.dev.vars`; never commit mail or authentication secrets.

`npm run account:create:local` creates an email-code account in local D1 and prompts only for email, display name and role. Password reset commands are retired. No code is logged or exposed by a public debug endpoint.

Both `npm run dev` and `npm run preview` use `http://localhost:8787`; run one at a time. Production uses `https://time-friend.northblue.cc`. Development aliases are explicit and production trusts only `AUTH_URL`.

`npm run auth:smoke` verifies OTP expiration, retry limits, concurrent redemption, send limits and disabled accounts without sending actual emails. With the app running locally, `npm run auth:http` verifies real handlers, native POST fallback and authenticated goal/to-do operations. Test helpers are never application routes or deployed Workers.

```text
code/                    # Git 仓库与应用工程根目录
├── src/                 # 应用源码
│   ├── app/             # 页面、布局和 API 路由（采用 Next.js 时使用）
│   ├── components/      # 复用 UI 组件
│   ├── lib/             # 业务逻辑、服务封装和工具函数
│   └── types/           # 共享类型
├── public/              # 图片、图标等静态资源
├── .gitignore
└── README.md
```

`package.json`、TypeScript 和框架配置位于此目录；从此目录运行依赖安装、开发和构建命令。

应用支持中英文切换、邮箱密码登录、个人目标与项目进度、快速子任务、按日待办和日历。待办可关联目标子任务并同步完成状态。不沿用参考项目的业务代码、密钥或部署资源。

本地规划文档保存在仓库外的 `../doc/`，不纳入 Git。

## Production

Live app: https://time-friend.northblue.cc

`wrangler.jsonc` targets production. `wrangler.local.jsonc` preserves local development storage and is used by the local scripts. Deploy with `npm run deploy`. Apply reviewed production migrations with `npx wrangler d1 migrations apply DB --remote`. Secrets are managed through Wrangler, never committed.
