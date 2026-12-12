# Acceptance Evidence

## Delivery

- Scope: 《地球转转》v0.1.2，新增太阳—地球—月球三维宇宙主入口，保留地球主页并接入太阳/月球知识任务。
- Version/commit: `c9ba4f8`。
- Environment: macOS，Node `v24.22.3`，pnpm `10.34.9`，Vite `8.4.2`，Playwright `1.66.0`，Chrome headless。
- Deployment: 用户明确接受暂不线上部署，本次仅完成本地交付。
- Date: 2026-12-12。

## Evidence

| Requirement | Method | Command/observation | Result | Artifact | Verified by |
|---|---|---|---|---|---|
| 默认入口为太阳—地球—月球系统 | Playwright | E2E + 截图 | 通过 | [cosmos-main.png](screenshots/cosmos-main.png) | 当前执行者 |
| 太阳、地球、月球为 3D 天体 | Three.js 场景 + Playwright | 真实浏览器运行 | 球体、光照、轨道和粒子星空可见 | cosmos 截图 | 当前执行者 |
| 地球持续自转并绕太阳公转 | 标签投影位置变化 + 暂停测试 | `tests/visual.spec.ts` | 运动通过，暂停后位置停止 | 测试日志 | 当前执行者 |
| 月球绕地球公转 | Three.js 动画 + 视觉截图 | 真实浏览器运行 | 月球轨道和月球球体可见 | cosmos 截图 | 当前执行者 |
| 点击太阳进入太阳知识任务 | Playwright | E2E | 打开太阳知识卡 | 测试日志 | 当前执行者 |
| 点击月球进入月球知识任务 | Playwright | E2E | 打开月球知识卡 | 测试日志 | 当前执行者 |
| 点击地球进入当前地球主页 | Playwright | E2E | 出现地球主题导航 | 测试日志 | 当前执行者 |
| 地球主页可返回宇宙入口 | Playwright | E2E | “宇宙”按钮返回三星系统 | 测试日志 | 当前执行者 |
| 月球拖入夜空完成任务 | Playwright 指针拖拽 | E2E | 显示完成反馈并获得月亮印章 | [moon-drag-success.png](screenshots/moon-drag-success.png) | 当前执行者 |
| 地球标签点击有效 | Playwright 点击标签 | E2E | 打开对应知识卡 | 测试日志 | 当前执行者 |
| 12 个知识点全部为直接操作 | Zod 内容测试 | `pnpm test` | 通过 | 测试日志 | 当前执行者 |
| 地球自转知识点可用 | 内容与资源校验 | `pnpm build` | 插画、语音、来源完整 | 构建日志 | 当前执行者 |
| 3 种视口无横向溢出 | Playwright | 1180×820、1024×768、820×1180 | 通过 | [cosmos-ipad-landscape.png](screenshots/cosmos-ipad-landscape.png) 等 | 当前执行者 |
| 减少动效 | Playwright | `reducedMotion` | 默认暂停，可手动继续 | 测试日志 | 当前执行者 |
| 离线重新打开 | Playwright `context.setOffline(true)` | E2E | 通过 | 测试日志 | 当前执行者 |
| 首屏资源预算 | Playwright resource timing | `tests/performance.spec.ts` | 约 1,148,949 bytes | 测试日志 | 当前执行者 |
| 动画性能 | requestAnimationFrame 采样 | `tests/performance.spec.ts` | 60.7fps | 测试日志 | 当前执行者 |
| 单元/组件测试 | Vitest | `pnpm test` | 26 项通过 | 测试日志 | 当前执行者 |
| 真实浏览器测试 | Playwright | `pnpm test:e2e` | 15 项通过 | 测试日志 | 当前执行者 |
| 生产构建与 PWA | Vite + Workbox | `pnpm build` | 36 项预缓存，约 4.16MiB | `dist/` | 当前执行者 |
| 依赖安全基线 | 依赖未新增 | v0.1.1 基线 | 本次无新增运行时依赖 | 依赖清单 | 当前执行者 |
| 浏览器清理 | 进程检查 | `pgrep` | 测试结束后无 Playwright 浏览器进程 | 终端日志 | 当前执行者 |

## Review findings

| Finding | Severity | Resolution | Evidence |
|---|---|---|---|
| 原先“太阳、月球、太阳系”入口概念层级不一致 | High | 改为太阳—地球—月球系统，太阳系入口移除 | 宇宙主入口 |
| 平面图片按钮缺少真实空间感 | High | 改为 Three.js 球体、光照、星空、轨道和镜头控制 | cosmos 截图 |
| 地球主页和宇宙入口关系不清晰 | High | 默认宇宙入口，点击地球进入主页，主页“宇宙”返回 | E2E |
| 月球和地球标签在初始视角重叠 | Medium | 增大月球轨道、调整天体尺寸和标签偏移 | 最新 cosmos 截图 |
| 真机性能和真实儿童测试未完成 | Medium | 列为后续验收项 | Not verified |

## Risk-specific checks

- Functional: 三星入口、知识卡、拖拽任务、地球主页往返、印章和离线均通过自动测试。
- Interface/contract: 内容 Schema 仍为本地静态契约；新增 Three.js 场景不依赖服务端。
- Regression: 原有地球热点、家长入口、首次引导、语音和印章继续通过。
- Security: 无账号、无运行时外部纹理请求；纹理和生成脚本本地化。
- Performance: 初始网络传输约 1.12MB，地球/宇宙动画采样 60.7fps，PWA 预缓存约 4.16MiB。
- Accessibility / UX / AX: 天体入口为可访问按钮，支持减少动效、暂停、先点后点替代操作和键盘焦点。
- Data migration / rollback: 本地进度版本仍为 1；可回退到 v0.1.1 提交 `2aeaea6`。
- ML evaluation / drift: 不适用。

## Not verified

- iPadOS Safari / Android Chrome 真机 3D 性能与手势。
- 真实儿童可用性观察。
- VoiceOver / TalkBack 人工测试。
- 儿童科普专家终审。
- 线上部署与线上回滚演练；用户明确接受本次不部署。

## Rollback

- Backup/path: 上一稳定版本 `2aeaea6` 的静态构建。
- Restore command: 切换静态发布目录并回退 Service Worker 缓存版本。
- Restore test: 本地构建可重建；线上回滚未演练。
- Remaining risk: 无线上环境，回滚仅保留本地版本能力。

## Release decision

- [ ] Ready
- [x] Ready with limitations
- [ ] Blocked
