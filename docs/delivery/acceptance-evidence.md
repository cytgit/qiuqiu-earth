# Acceptance Evidence

## Delivery

- Scope: 《地球转转》v0.1.3，宇宙主入口新增太阳耀斑/日珥/日冕与地球昼夜模拟。
- Version/commit: `6034971`。
- Environment: macOS，Node `v24.22.3`，pnpm `10.34.9`，Vite `8.4.2`，Playwright `1.66.0`，Chrome headless。
- Deployment: 用户明确接受暂不线上部署，本次仅本地交付。
- Date: 2026-12-12。

## Evidence

| Requirement | Method | Command/observation | Result | Artifact | Verified by |
|---|---|---|---|---|---|
| 太阳不再是纯黄色球体 | 真实浏览器截图 | cosmos 截图 | 可见颗粒表面、日冕和日珥 | [cosmos-main.png](screenshots/cosmos-main.png) | 当前执行者 |
| 太阳具有日珥和耀斑 | Three.js 动画 + 截图 | `tests/visual.spec.ts` | 7 组日珥和周期性粒子耀斑 | 视觉截图 | 当前执行者 |
| 地球呈现昼夜分界 | 昼夜 Shader + 截图 | cosmos 截图 | 地球明显分为受光面与夜面 | cosmos 截图 | 当前执行者 |
| 夜间城市灯光 | 夜景纹理 + Shader | 真实浏览器运行 | 夜面显示暖色灯光 | cosmos 截图 | 当前执行者 |
| 公转时太阳方向持续变化 | 程序动画 + 标签运动测试 | `tests/visual.spec.ts` | 地球受光方向和轨道位置变化 | 测试日志 | 当前执行者 |
| 暂停停止运动与耀斑 | Playwright | `tests/visual.spec.ts` | 暂停后位置停止 | 测试日志 | 当前执行者 |
| 减少动效默认暂停 | Playwright `reducedMotion` | 视觉测试 | 通过 | 测试日志 | 当前执行者 |
| 太阳/月球/地球入口 | Playwright | E2E | 太阳/月球知识卡、地球主页均通过 | 测试日志 | 当前执行者 |
| 月拖入夜空得印章 | Playwright 指针拖拽 | E2E | 通过 | [moon-drag-success.png](screenshots/moon-drag-success.png) | 当前执行者 |
| 3 种视口无横向溢出 | Playwright | 1180×820、1024×768、820×1180 | 通过 | cosmos/Earth 截图 | 当前执行者 |
| 离线重新打开 | Playwright `context.setOffline(true)` | E2E | 通过，太阳/地球/月球纹理已预缓存 | 测试日志 | 当前执行者 |
| 首屏资源预算 | Playwright resource timing | `tests/performance.spec.ts` | 约 1,418,096 bytes | 测试日志 | 当前执行者 |
| 动画性能 | requestAnimationFrame 采样 | `tests/performance.spec.ts` | 60.7fps | 测试日志 | 当前执行者 |
| 单元/组件测试 | Vitest | `pnpm test` | 26 项通过 | 测试日志 | 当前执行者 |
| 真实浏览器测试 | Playwright | `pnpm test:e2e` | 15 项通过 | 测试日志 | 当前执行者 |
| 生产构建与 PWA | Vite + Workbox | `pnpm build` | 38 项预缓存，约 4.42MiB | `dist/` | 当前执行者 |

## Risk-specific checks

- Functional: 太阳活动、地球昼夜、自转公转、暂停、知识卡和拖拽任务均通过。
- Interface/contract: 本地静态契约无变化；新增纹理随 PWA 本地缓存。
- Regression: 原有地球主页、首次引导、印章、家长入口和离线继续通过。
- Security: 无外部运行时资源请求，纹理和生成脚本本地化。
- Performance: 初始传输约 1.42MB，动画采样 60.7fps，PWA 预缓存 38 项。
- Accessibility / UX / AX: 减少动效默认暂停，天体入口可键盘访问，知识任务保留先点后点替代。
- Data migration / rollback: 本地进度版本 1 未变化；可回退到 `541c615`。
- ML evaluation / drift: 不适用。

## Not verified

- iPadOS Safari / Android Chrome 真机性能与手势。
- 真实儿童可用性观察。
- VoiceOver / TalkBack 人工测试。
- 儿童科普专家终审。
- 线上部署与线上回滚演练；用户已明确接受暂不部署。

## Release decision

- [ ] Ready
- [x] Ready with limitations
- [ ] Blocked
