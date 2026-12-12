# Acceptance Evidence

## Delivery

- Scope: 《地球转转》v0.1.4，写实太阳表面、日冕、日珥、耀斑和 HDR Bloom。
- Version/commit: `bff2f02`。
- Environment: macOS，Node `v24.22.3`，pnpm `10.34.9`，Vite `8.4.2`，Playwright `1.66.0`，Chrome headless。
- Deployment: 用户明确接受暂不线上部署，本次仅本地交付。
- Date: 2026-12-12。

## Evidence

| Requirement | Method | Command/observation | Result | Artifact | Verified by |
|---|---|---|---|---|---|
| 太阳不再呈现平面黄色球体 | 真实浏览器截图 | cosmos 截图 | FBM 颗粒表面、白热核心和橙红边缘可见 | [cosmos-main.png](screenshots/cosmos-main.png) | 当前执行者 |
| 太阳具有真实感日冕 | Shader 渲染 + 截图 | 浏览器运行 | 球壳日冕与 HDR 高光扩散可见 | cosmos 截图 | 当前执行者 |
| 日珥不再为粗圆环 | Three.js 几何 + 截图 | 12 组细薄等离子弧 | 通过 | cosmos 截图 | 当前执行者 |
| 周期性耀斑 | 粒子动画 | 浏览器运行 | 约 7 秒循环，2.4 秒持续 | 测试日志 | 当前执行者 |
| HDR Bloom | EffectComposer + UnrealBloomPass | 浏览器运行 | 只有高亮区域产生明显 Bloom | 截图 | 当前执行者 |
| 地球昼夜模拟保持正常 | 昼夜 Shader + 截图 | 太阳方向实时更新 | 昼夜分界和城市灯光可见 | cosmos 截图 | 当前执行者 |
| 暂停与减少动效 | Playwright | 视觉测试 | 暂停停止运动和耀斑动画 | 测试日志 | 当前执行者 |
| 太阳/月球/地球入口 | Playwright | E2E | 知识卡与地球主页进入正常 | 测试日志 | 当前执行者 |
| 月拖入夜空得印章 | Playwright | E2E | 通过 | [moon-drag-success.png](screenshots/moon-drag-success.png) | 当前执行者 |
| 3 种视口无横向溢出 | Playwright | 1180×820、1024×768、820×1180 | 通过 | cosmos/Earth 截图 | 当前执行者 |
| 离线重新打开 | Playwright `context.setOffline(true)` | E2E | 通过，太阳与地球纹理已预缓存 | 测试日志 | 当前执行者 |
| 首屏资源预算 | Playwright resource timing | `tests/performance.spec.ts` | 约 1,421,087 bytes | 测试日志 | 当前执行者 |
| 动画性能 | requestAnimationFrame 采样 | `tests/performance.spec.ts` | 60.7fps | 测试日志 | 当前执行者 |
| 单元/组件测试 | Vitest | `pnpm test` | 26 项通过 | 测试日志 | 当前执行者 |
| 真实浏览器测试 | Playwright | `pnpm test:e2e` | 15 项通过 | 测试日志 | 当前执行者 |
| 生产构建与 PWA | Vite + Workbox | `pnpm build` | 38 项预缓存，约 4.43MiB | `dist/` | 当前执行者 |

## Risk-specific checks

- Functional: 太阳 FBM、日冕、日珥、耀斑、Bloom、地球昼夜和原有交互均正常。
- Interface/contract: 内容 Schema 无变化；新增后处理不引入外部服务。
- Regression: 首屏引导、印章、家长入口、太阳/月球任务和地球主页往返继续通过。
- Security: 所有纹理和 Shader 本地化，无外部运行时请求。
- Performance: 初始传输约 1.42MB，动画采样 60.7fps，PWA 预缓存 38 项。
- Accessibility / UX / AX: 减少动效默认暂停，所有天体入口保留按钮语义。
- Data migration / rollback: 本地进度版本 1 未变化；可回退到 `627b226`。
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
