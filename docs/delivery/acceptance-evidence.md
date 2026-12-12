# Acceptance Evidence

## Delivery

- Scope: 《地球转转》v0.1.1，12 个知识点全部改为直接操作型互动，新增沉浸式星空、热点点击修复和完整拖拽反馈。
- Version/commit: `d0585e6`（v0.1.1 交互重构）；上一稳定版本 `fc8d8b6`（v0.1.0）。
- Environment: macOS，Node `v24.22.3`，pnpm `10.34.9`，Vite `8.4.2`，Playwright `1.66.0`，Chrome headless。
- Date: 2026-12-12。

## Evidence

| Requirement | Method | Command/observation | Result | Artifact | Verified by |
|---|---|---|---|---|---|
| 地球标签可直接点击 | Playwright 点击 `.globe-hotspot__label` | `pnpm test:e2e` | 打开对应知识卡 | 测试日志 | 当前执行者 |
| 热点命中区不小于 64px | Playwright `boundingBox` | `tests/visual.spec.ts` | 通过 | 测试日志 | 当前执行者 |
| 12 个知识点全部为直接操作 | Zod 内容测试 | `pnpm test` | 无 `options`，均为 `drag-to-target` | 测试日志 | 当前执行者 |
| 清水拖到大象目标完成 | Playwright 鼠标拖拽 | E2E | 显示成功反馈并获得大象印章 | 测试报告 | 当前执行者 |
| 目标未拿起对象时给出温和提示 | Playwright | E2E | 显示重试文案，不扣分 | 测试报告 | 当前执行者 |
| 非拖动替代操作 | 组件测试 | 先点对象再点目标 | 任务完成 | 测试日志 | 当前执行者 |
| 天空成为全屏星空 | Playwright 截图与场景断言 | E2E + 截图 | 星空、轨道和三个天体入口可见 | [sky-scene.png](screenshots/sky-scene.png) | 当前执行者 |
| 月球任务题目与拖拽对象同屏 | Playwright | 月球知识卡截图 | 题目、月球对象、夜空目标同时可见 | [moon-drag-challenge.png](screenshots/moon-drag-challenge.png) | 当前执行者 |
| 月球拖入夜空完成任务 | Playwright 鼠标拖拽 | E2E | 显示完成徽标并获得月亮印章 | [moon-drag-success.png](screenshots/moon-drag-success.png) | 当前执行者 |
| 完成反馈和印章持久化 | Playwright + localStorage | E2E | 刷新后印章保持已获得 | 测试报告 | 当前执行者 |
| 1180×820 无横向溢出 | Playwright | `tests/visual.spec.ts` | 通过 | [ipad-landscape.png](screenshots/ipad-landscape.png) | 当前执行者 |
| 1024×768 无横向溢出 | Playwright | `tests/visual.spec.ts` | 通过 | [tablet-4x3.png](screenshots/tablet-4x3.png) | 当前执行者 |
| 820×1180 竖屏无横向溢出 | Playwright | `tests/visual.spec.ts` | 通过 | [tablet-portrait.png](screenshots/tablet-portrait.png) | 当前执行者 |
| 竖屏知识卡为底部抽屉 | Playwright | `tests/visual.spec.ts` | 通过 | [portrait-knowledge-drawer.png](screenshots/portrait-knowledge-drawer.png) | 当前执行者 |
| 减少动效 | Playwright `reducedMotion` | `tests/visual.spec.ts` | 循环动画关闭 | 测试日志 | 当前执行者 |
| 离线重新打开 | Playwright `context.setOffline(true)` | E2E | 通过 | 测试日志 | 当前执行者 |
| 首屏资源预算 | Playwright resource timing | `tests/performance.spec.ts` | 约 759,853 bytes | 测试日志 | 当前执行者 |
| 地球动画性能 | requestAnimationFrame 采样 | `tests/performance.spec.ts` | 60.7fps | 测试日志 | 当前执行者 |
| 单元/组件测试 | Vitest | `pnpm test` | 25 项通过 | 测试日志 | 当前执行者 |
| 真实浏览器测试 | Playwright | `pnpm test:e2e` | 13 项通过 | 测试日志 | 当前执行者 |
| 生产构建与 PWA | Vite + Workbox | `pnpm build` | 34 项预缓存，约 3.76MiB | `dist/` | 当前执行者 |
| 依赖安全基线 | pnpm audit | v0.1.0 审计无高危已知漏洞；v0.1.1 依赖集未变化 | v0.1.1 在线复核因 ECONNRESET 未完成 | 终端日志 | 当前执行者 |
| 浏览器清理 | 进程检查 | `pgrep` | 测试结束后无 Playwright 浏览器进程 | 终端日志 | 当前执行者 |

## Review findings

| Finding | Severity | Resolution | Evidence |
|---|---|---|---|
| 标签位于 64px 按钮命中区外且 `pointer-events:none` | High | 改为 React 热点覆盖层，标签与圆点同属一个按钮 | 标签点击 E2E |
| 天空只是右侧卡片列表 | High | 改为全屏沉浸式星空场景 | 星空截图 |
| 互动为三选一，不符合不识字儿童预期 | High | 12 个知识点全部改为对象拖到目标 | 内容测试、拖拽 E2E |
| 星空入口持续漂浮导致自动点击不稳定 | Medium | 悬停暂停动画，自动测试使用强制点击或直接操作 | E2E |
| 月球任务面板被网格定位到屏幕外 | High | 覆盖 `grid-column` / `grid-row`，改为屏幕内浮层 | 面板边界检查 |
| iPadOS Safari、Android Chrome 真机未验收 | Medium | 列为线上验收前置项 | Not verified |

## Risk-specific checks

- Functional: 标签点击、拖拽、目标重试、完成、印章、天空和语音均通过自动或真实浏览器验证。
- Interface/contract: `drag-to-target` Zod Schema 为唯一互动契约；无服务端接口。
- Regression: 首次引导、家长入口、离线、主题切换和知识卡继续通过。
- Security: 无账号、无外部运行时字体、无追踪脚本；依赖审计无高危已知漏洞。
- Performance: 初始网络传输约 760KB，地球采样 60.7fps，PWA 预缓存约 3.76MiB。
- Accessibility / UX / AX: 标签可点击、拖拽有先点后点替代、焦点环、字幕、减少动效和 64px 热点均覆盖。
- Data migration / rollback: 本地进度版本仍为 1；可回退到 v0.1.0 静态构建。
- ML evaluation / drift: 不适用。

## Not verified

- iPadOS Safari 真机拖拽、离线和性能。
- Android Chrome 真机兼容性。
- 3–5 名目标儿童的人工可用性观察。
- VoiceOver / TalkBack 真实辅助技术测试。
- 儿童科普专家终审。
- 线上 HTTPS 部署和回滚演练。
- v0.1.1 依赖审计在线复核；本次重构未新增运行时依赖，v0.1.0 审计结果仍作为基线。

## Rollback

- Backup/path: 上一稳定版本 `fc8d8b6` 的静态构建。
- Restore command: 切换静态发布目录并回退 Service Worker 缓存版本。
- Restore test: 本地构建可重建；线上回滚未演练。
- Remaining risk: 线上平台和缓存策略尚未确定。

## Release decision

- [ ] Ready
- [x] Ready with limitations
- [ ] Blocked
