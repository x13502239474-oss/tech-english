# Tech English — 科技与专业英语学习 PWA

面向 AI 使用者、程序员、独立开发者及科技英语学习者的系统化词汇学习 PWA（Progressive Web App），打通「日常通用高频英语 → 软件与开发动词 → 逻辑状态词 → AI / 编程 / 前后端 / 数据库 / Git / 架构专业词汇」的完整学习路径。

## 核心特性

- **1,600 去重高质量词条**：覆盖基础、中级、进阶三个难度层级，收录 280+ 专业短语与 90+ 常见技术缩写；重点词条提供普通英语语境与计算机/AI 专业语境双重视角解释、标准 IPA 音标、双语自然例句、常见搭配与相关词汇交叉跳转。
- **12 大专业分类 + A-Z 全字母词典**：两大一级浏览体系共享同一套唯一主记录词库与学习进度。
- **每日学习 + SM-2 间隔重复复习**：支持自定义每日新词量与学习范围，基于遗忘曲线自动安排今日待复习、逾期、错误与不熟悉队列。
- **7 种专项测验模式**：英译中、中译英、英文拼写、听音辨词、例句填空、四选一综合、专业语境辨义。
- **收藏、生词本、错题本与自定义词单**：全量本地存储（IndexedDB + `localStorage` 兜底），支持 JSON 备份导出与合并/覆盖恢复。
- **离线可用 & iPhone / 桌面端适配**：内置 Service Worker 预缓存与 Web App Manifest，适配 iPhone 刘海屏/灵动岛安全区域与底部导航栏。

## 本地运行与测试

```bash
# 安装依赖
npm install

# 启动本地开发服务器
npm run dev

# 校验词库完整性与数据质量门禁
npm run vocab:validate

# 运行单元测试与词库一致性测试
npm test

# 构建生产环境 PWA 静态产物 (dist/)
npm run build

# 本地预览生产构建
npm run preview
```

## GitHub Pages 部署指南

本项目已针对 GitHub Pages 子路径完成相对路径适配（`vite.config.ts` 中 `base: './'`，`HashRouter` 路由，并内置 `public/.nojekyll`）。

### 方式一：GitHub Actions 自动部署（推荐）

仓库已提供 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)：

1. 将代码推送至 GitHub 仓库的 `main` 分支。
2. 在 GitHub 仓库进入 **Settings → Pages → Build and deployment**，将 **Source** 设置为 **GitHub Actions**。
3. 每次推送到 `main` 后，工作流会自动运行 `npm test` 与 `npm run build` 并部署 `dist/`。

### 方式二：手动发布 `dist/` 到 `gh-pages` 分支

```bash
npm run build
# 将 dist/ 目录内容推送至 gh-pages 分支后，在 Settings -> Pages 选择 gh-pages 分支根目录
```

## iPhone 安装为独立 App（PWA）

1. 使用 **iPhone Safari** 打开部署后的 GitHub Pages 链接。
2. 点击底部工具栏的 **「分享」** 按钮。
3. 向下滑动并选择 **「添加到主屏幕」**，即可作为独立离线应用使用。
