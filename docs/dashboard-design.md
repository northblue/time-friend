# Time Friend — App-style Dashboard 改版需求

## 1. 项目目标

将 Time Friend 从传统网站式界面升级为更接近原生 App 的任务管理工具。

核心设计原则：

**打开 Time Friend，3 秒内知道该做什么；完成一件事，只需要点击一次。**

首页不再以介绍或菜单导航为核心，而是直接展示用户的待办任务和最近完成的工作。

## 2. 首页 Today Dashboard

建议首页按照以下顺序展示：

### A. Today — 今日任务

- 展示今天需要完成的 Todo
- 支持直接勾选完成
- 显示任务名称、所属项目、优先级
- 支持快速添加任务
- 已完成任务立即更新状态，不必刷新页面

### B. Upcoming — 即将到来

- 展示未来 7 天的任务
- 显示到期时间
- 优先突出临近截止日期的任务
- 可以点击进入任务详情

### C. Recently Completed — 最近完成

- 展示最近 7 天完成的任务
- 显示任务完成时间
- 可以按项目分组
- 让用户能够回顾自己的成果，而不仅是看到未完成任务

### D. Goals / Milestones — 长期目标

- 展示正在进行的目标或项目
- 使用简单的进度条展示完成进度
- 支持查看目标关联的任务

## 3. UI / UX 设计

整体采用现代、简洁的 App 风格。

### Mobile First

- 底部导航：Today / Planner / Goals / More
- 大尺寸点击区域
- 支持快速操作
- 尽量减少页面跳转

### Desktop

- 左侧导航栏
- Dashboard 多列布局
- 充分利用宽屏空间
- 与移动端保持一致的视觉设计

### 视觉风格

- 简洁的卡片式布局
- 清晰的层级结构
- More → Appearance 提供 Earthy、Ocean、Summer、Dusk、Energy 五套浅色配色，Earthy 为默认；主题必须覆盖 Dashboard、Planner、Goals、Calendar、表单、弹窗、选中状态和移动导航，不只改变页面背景
- 主题使用同一套 CSS 变量与组件，选择后即时生效并保存到浏览器 Cookie
- Dark Theme 尚未实现，作为后续候选
- 保持动画轻量、交互流畅

## 4. 技术实现要求

- 优先复用现有 Next.js、TypeScript、Tailwind CSS 架构
- 优先使用现有组件和数据模型
- 保持已有功能正常运行
- 不要使用静态假数据替代真实任务数据
- 不要为了改版引入不必要的依赖
- 后续考虑 PWA 支持

## 5. 开发步骤

第一阶段：检查现有项目结构、路由、任务模型和组件，提出最小改版方案。

第二阶段：实现 Today Dashboard，接入真实 Todo 数据，支持勾选和快速添加。

第三阶段：加入 Upcoming 和 Recently Completed。

第四阶段：优化 Mobile / Desktop 响应式布局。

第五阶段：考虑 Goals / Milestones 和 PWA。

## 6. 已有功能和组件分析

### 当前功能：
- 用户认证系统（邮箱验证码）
- 任务管理（待办、计划、完成）
- 目标管理（长期/短期目标）
- 仪表板视图（Today 页面展示今日任务等）

### 现有组件：
- `src/components/dashboard-board.tsx` - 当前的 Dashboard 实现
- `src/lib/dashboard.ts` - 数据处理逻辑
- `src/app/today/page.tsx` - Today 页面入口
- `src/components/app-shell.tsx` - 应用外壳和导航

### 数据模型：
- User、Session、Account、Verification、RateLimit
- Goal、Subgoal、Todo
