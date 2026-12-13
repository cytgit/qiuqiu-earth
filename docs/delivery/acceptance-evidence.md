# Acceptance Evidence

## Delivery

- Scope: 《地球转转》v0.1.7，写实太阳场景、无衬线字体与 PWA 自动更新修复。
- Version/commit: `v0.1.7` / `acb7487`。
- Environment: macOS，Node `v24.22.3`，pnpm `10.34.9`，Vite `8.4.2`，Playwright `1.66.0`，Chrome headless。
- Deployment: 用户明确接受暂不线上部署，本次仅本地交付。
- Date: 2026-12-13。

## Evidence

| Requirement | Method | Command/observation | Result | Artifact | Verified by |
|---|---|---|---|---|---|
| 新 Service Worker 不再长期等待 | 构建契约 + 浏览器运行 | 检查 `sw.js` 与激活状态 | 包含 `self.skipWaiting()`、`clientsClaim()`，最终进入 `activated` | `tests/pwa-update.spec.ts` | 当前执行者 |
| 旧缓存可迁移到新字体版本 | 构造旧 prompt SW + 楷体缓存，再切换新构建 | 本地 4182 端口升级模拟 | 新 SW 激活并接管；最后刷新后字体变为 `PingFang SC`，旧字体声明消失 | 升级模拟日志 | 当前执行者 |
| 全页面不再出现楷体或宋体 | Playwright 计算样式检查 | 主场景、太阳知识卡、印章册、地球主页 | 所有可见文字仅计算出一套 `PingFang SC / Noto Sans SC / Microsoft YaHei / sans-serif` 字体栈 | 测试日志 | 当前执行者 |
| 太阳表面不再由程序化色块覆盖 | 真实太阳纹理 + Shader 归一化 | 默认和缩放视角检查 | 米粒组织、活动区和明暗结构连续可辨 | [cosmos-main.png](screenshots/cosmos-main.png) | 当前执行者 |
| 日面颜色与临边昏暗可信 | 暖白黑体色 + 五阶临边昏暗 | 真实浏览器截图 | 日面为暖白色，边缘更暗且略偏红 | cosmos 截图 | 当前执行者 |
| 日冕不再是均匀放射状光晕 | `r^-2.5` K 冕、低频冕流、极区变暗 | 默认视角检查 | 日冕低亮度贴合日面，未遮盖米粒组织 | cosmos 截图 | 当前执行者 |
| 日珥不再是粗圆管 | 锥形等离子带 + 流动噪声 | 缩放视角检查 | 日珥呈细薄、端部渐隐的等离子结构 | cosmos 截图 | 当前执行者 |
| 耀斑位于局部活动区 | 局部表面亮核 + 4 条磁弧 + 定向粒子 | 首屏动画检查 | 亮核、少量粒子和日面高亮集中在同一活动区 | cosmos 截图 | 当前执行者 |
| 色调映射与 Bloom 顺序正确 | `RenderPass` → `UnrealBloomPass` → `OutputPass` | 浏览器运行 | ACES 曝光 `0.92`；Bloom 强度 `0.34`、半径 `0.22`、阈值 `0.92` | 测试日志 | 当前执行者 |
| 太阳/月球/地球入口保持正常 | Playwright E2E | `pnpm test:e2e` | 知识卡与地球主页往返通过 | 测试日志 | 当前执行者 |
| 月球拖入夜空得印章 | Playwright E2E | `pnpm test:e2e` | 通过 | [moon-drag-success.png](screenshots/moon-drag-success.png) | 当前执行者 |
| 暂停与减少动效 | Playwright | 视觉测试 | 暂停后自转、公转和耀斑停止推进；减少动效默认暂停 | 测试日志 | 当前执行者 |
| 3 种视口无横向溢出 | Playwright | 1180×820、1024×768、820×1180 | 通过 | cosmos/Earth 截图 | 当前执行者 |
| 离线重新打开 | Playwright `context.setOffline(true)` | E2E | 通过，太阳纹理已预缓存 | 测试日志 | 当前执行者 |
| 首屏资源预算 | Playwright resource timing | `tests/performance.spec.ts` | 1,681,228 bytes | 测试日志 | 当前执行者 |
| 动画性能 | requestAnimationFrame 采样 | `tests/performance.spec.ts` | 60.7fps | 测试日志 | 当前执行者 |
| 单元/组件测试 | Vitest | `pnpm test` | 26 项通过 | 测试日志 | 当前执行者 |
| 真实浏览器测试 | Playwright | `pnpm test:e2e` | 17 项通过 | 测试日志 | 当前执行者 |
| 生产构建与 PWA | Vite + Workbox | `pnpm build` | 38 项预缓存，约 4,798.69KiB | `dist/` | 当前执行者 |
| 纹理授权与来源 | 素材文档与许可证 | 文档检查 | Solar System Scope，CC BY 4.0；代码参考 MIT | [space-assets.md](space-assets.md) | 当前执行者 |

## Risk-specific checks

- Functional: 太阳光球层、临边昏暗、日冕、日珥、耀斑、地球昼夜、无衬线字体和原有交互均正常。
- Interface/contract: 内容 Schema、进度存储和页面接口无变化；没有新增外部运行时服务。
- Regression: 首屏引导、印章、家长入口、太阳/月球任务和地球主页往返继续通过。
- Security: 所有纹理和 Shader 本地化，无账号、追踪或外部运行时纹理请求。
- Performance: 首屏约 1.68MB，动画采样 60.7fps，PWA 预缓存 38 项，字体切换没有新增网络字体请求。
- Accessibility / UX / AX: 减少动效默认暂停，所有天体入口保留按钮语义和可点击标签。
- Data migration / rollback: 无业务数据迁移；可回退到 v0.1.6 提交 `dbb284a`。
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
