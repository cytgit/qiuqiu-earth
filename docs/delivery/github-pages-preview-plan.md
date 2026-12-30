# GitHub Pages 在线预览部署方案

- 日期：2026-12-30
- 状态：待确认
- 目标地址：`https://cytgit.github.io/qiuqiu-earth/`

## 目标

- 通过 GitHub Actions 将生产构建发布到 GitHub Pages。
- 保证网站在仓库子路径 `/qiuqiu-earth/` 下正确加载页面、纹理、科学数据、场景素材、音频和 PWA。
- 修复当前 CI 浏览器测试超时问题，使 Pages 只在 CI 成功后部署。
- 保留本地根路径预览 `http://127.0.0.1:4176/`。

## 当前问题

1. Vite 未配置 `base`，默认按站点根路径 `/` 构建。
2. PWA manifest 的 `start_url`、`scope` 和图标均使用根路径。
3. 多个运行时资源使用 `/textures/`、`/earth/`、`/scenes/`、`/audio/`、`/cutouts/` 绝对路径，在项目 Pages 子路径下会请求到错误位置。
4. 现有 CI 单 Job 超时 `25 分钟`，浏览器测试曾运行到 `24.1 分钟`后因截图超时和 Job 上限失败。
5. 当前没有 GitHub Pages 部署工作流。

## 实现方案

### 1. 可配置 base 与公共资源

- `vite.config.ts` 从 `VITE_BASE_PATH` 读取构建 base，本地默认 `/`，Pages 使用 `/qiuqiu-earth/`。
- 新增 `publicAssetUrl(path)` 工具，统一生成 `import.meta.env.BASE_URL` 下的公共资源地址。
- 更新以下运行时资源入口：
  - `earthScience.ts` 的科学数据 fetch。
  - `EarthGlobe` 和 `SkyOrrery` 的地球、太阳、月球纹理加载。
  - `spots.ts` 的音频、场景图、缩略图和拼图素材。
  - 太空场景中动态 `backgroundImage` 纹理地址。
- `index.html` 的图标和静态入口改用 Vite 的 `%BASE_URL%`。
- PWA manifest 的 `start_url`、`scope` 和图标改为基于构建 base。

### 2. CI 稳定化

- CI 拆分为：
  - 静态检查 Job：格式、TypeScript、Vitest、构建。
  - 浏览器测试矩阵：Playwright 分为 `2` 个 shard 并行运行。
- 浏览器 Job 超时上限调整为 `30 分钟`，CI Playwright 单测超时调整为 `150 秒`，断言超时调整为 `20 秒`。
- 每个 shard 分别上传 `output/playwright/` 产物，避免单个 Job 达到 25 分钟上限。
- 保留 push 和 pull request 的现有触发范围。

### 3. GitHub Pages 工作流

- 新增 `.github/workflows/pages.yml`。
- 触发方式：
  - CI 在 `master` 成功后自动部署。
  - 支持手动 `workflow_dispatch`。
- 权限：
  - `contents: read`
  - `pages: write`
  - `id-token: write`
- 构建命令使用 `VITE_BASE_PATH=/qiuqiu-earth/ pnpm build`。
- 使用 `actions/configure-pages`、`actions/upload-pages-artifact` 和 `actions/deploy-pages`。
- 部署环境为 `github-pages`，输出线上 URL。

### 4. GitHub 仓库设置

- 在仓库 `Settings → Pages` 中将发布源设置为 `GitHub Actions`。
- 若 CI 修复后仍未通过，Pages 不部署失败提交。

## 改动范围

- `vite.config.ts`
- `index.html`
- `src/lib/publicAssetUrl.ts`（新增）
- `src/components/globe/earthScience.ts`
- `src/components/globe/EarthGlobe.tsx`
- `src/components/cosmos/SkyOrrery.tsx`
- `src/content/spots.ts`
- `playwright.config.ts`
- `.github/workflows/ci.yml`
- `.github/workflows/pages.yml`（新增）
- 相关静态路径与构建回归测试
- `docs/delivery/github-pages-preview-acceptance.md`

## 风险与回滚

- 风险：批量资源路径改错会导致图片、音频或科学图层缺失。
- 控制：本地执行根路径和 `/qiuqiu-earth/` 子路径构建，检查 HTML、manifest、service worker、JSON fetch 和核心素材响应。
- 风险：PWA scope 不正确会安装失败或缓存旧资源。
- 控制：校验 manifest、service worker scope 和线上缓存版本。
- 风险：CI shard 仍可能被 WebGL 测试拖慢。
- 控制：先验证 CI 全部通过，再允许 Pages 自动部署；失败时不发布。
- 回滚：
  - 将 Pages 发布源切回原状态或停用 `pages.yml`。
  - 重新部署上一个正常提交。
  - 本地资源路径改动可通过单个提交 revert。

## 验证

- 本地根路径构建、单元测试、目标 Playwright 和完整构建通过。
- 使用 `VITE_BASE_PATH=/qiuqiu-earth/` 构建后，所有 JS、CSS、图标、纹理、JSON、场景图和音频请求均带正确前缀。
- PWA manifest 的 `start_url`、`scope` 和图标指向 `/qiuqiu-earth/`。
- GitHub CI 的静态检查与两个浏览器 shard 全部成功。
- Pages 工作流成功完成并产出 `https://cytgit.github.io/qiuqiu-earth/`。
- 线上首屏、地球入口、科学图层、音效、PWA manifest 和 service worker 冒烟通过。
- 仅按用户明确授权推送；部署结果和回滚版本记录到验收文档。

## 实施阶段

1. 实现可配置 base 和公共资源路径统一。
2. 修正 PWA、HTML、运行时 fetch 和纹理路径。
3. 拆分并稳定 CI 浏览器测试。
4. 新增 Pages 部署工作流。
5. 本地执行根路径和子路径完整验证。
6. 推送并等待 CI 与 Pages 部署。
7. 线上冒烟并更新验收记录。
