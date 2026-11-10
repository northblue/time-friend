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

Email/password login, database sessions and logout use Better Auth with Prisma/D1. The goals page requires an active account and only reads goals owned by that user. Account roles are `USER` and `ADMIN`; the administrator dashboard is not implemented yet. Public registration is disabled.

`npm run setup:local` creates an ignored `.dev.vars` with a random local secret without overwriting existing settings. `npm run account:create:local` prompts for email, display name, role and a hidden password; it only writes to the local D1 database. Passwords must be at least 12 characters and at most 72 UTF-8 bytes. Existing accounts are not overwritten. No permanent account or default password is installed automatically.

If a local password is forgotten or was entered incorrectly, run `npm run account:password:local`. Enter the existing email and the new password twice (input stays hidden). This local operator tool atomically updates the password and revokes existing sessions using D1 batch; it preserves the user's role and personal data. It is not a public password-recovery endpoint and never modifies a remote database.

Both `npm run dev` and `npm run preview` use `http://localhost:8787`; run one at a time. `AUTH_URL` must match the browser's origin (including port). Use a fresh `AUTH_SECRET` and an HTTPS `AUTH_URL` for production; never reuse the local secret.

Use `http://localhost:8787/login` on this computer. A LAN IP is a different origin and requires explicit development and authentication configuration. Login forms explicitly POST to `/api/login` as a fallback when JavaScript is unavailable; credentials must never be sent in a URL. The loading boundary is scoped to goals so that the login form can be rendered without depending on streamed client reveal scripts.

The current LAN development alias `http://192.168.4.21:8787` is explicitly configured in `next.config.ts` and `src/lib/auth.ts`. The auth alias applies only when `NEXTJS_ENV=development`; production trusts only `AUTH_URL`. Update these explicit local entries if your LAN IP changes. Verify it with `npm run auth:http -- http://192.168.4.21:8787`.

`npm run auth:smoke` verifies authentication in a test Worker and cleans its accounts. With a Workers preview already running, `npm run auth:http` verifies the real Next.js handlers and private goal rendering. Test workers under `scripts/` are never deployed or exposed as application endpoints.

Before public release, finish account recovery/verification policy, administrator management, dependency audit remediation and production CPU testing for password hashing. Session cookies are HttpOnly and SameSite=Lax, with Secure enabled for HTTPS. Login attempts use a persistent atomic D1 rate limiter. Account status is rechecked on protected reads; the future administrator disable action must revoke all of the user's sessions when disabling the account.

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
