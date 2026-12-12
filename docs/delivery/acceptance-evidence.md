# Acceptance Evidence

## Delivery

- Scope: 《地球转转》v0.1.0，12 个知识点、3D 地球、语音、互动、印章、天空模式、家长设置和离线 PWA。
- Version/commit: `4433c54`（验证稳定化）；合并提交 `8cf7d7c`；设计基线 `7f2091d`。
- Environment: macOS，Node `v24.22.3`，pnpm `10.34.9`，Vite `8.4.2`，Playwright `1.66.0`，Chrome headless。
- Date: 2026-12-12。

## Evidence

| Requirement | Method | Command/observation | Result | Artifact | Verified by |
|---|---|---|---|---|---|
| 12 个知识点、每主题 3 个 | Vitest 内容 Schema 测试 | `pnpm test` | 22 tests passed | 测试日志 | 当前执行者 |
| 中文语音、字幕和资源完整 | 内容资源测试与构建校验 | `pnpm build` | 34 项预缓存，构建成功 | `dist/` | 当前执行者 |
| 首次引导进入大象卡 | Playwright | `pnpm test:e2e` | 通过 | 测试报告 | 当前执行者 |
| 语音点击后真实播放 | Playwright 检查 `HTMLAudioElement` | E2E | `paused=false`，播放时长增长 | 测试日志 | 当前执行者 |
| 错误答案温和重试 | Playwright | E2E | 显示重试文案，不记失败 | 测试报告 | 当前执行者 |
| 正确互动生成印章并持久化 | Playwright + localStorage | E2E | 刷新后印章仍为已获得 | 测试报告 | 当前执行者 |
| 天空模式可进入月球知识卡 | Playwright | E2E | 通过 | 测试报告 | 当前执行者 |
| 家长入口必须长按 2 秒 | Playwright 鼠标按住 | E2E | 短按不打开，长按打开 | 测试报告 | 当前执行者 |
| 首次加载后离线可用 | Playwright `context.setOffline(true)` | E2E | 断网重载成功 | 测试报告 | 当前执行者 |
| 1180×820 无横向溢出 | Playwright | `tests/visual.spec.ts` | 通过 | [ipad-landscape.png](screenshots/ipad-landscape.png) | 当前执行者 |
| 1024×768 无横向溢出 | Playwright | `tests/visual.spec.ts` | 通过 | [tablet-4x3.png](screenshots/tablet-4x3.png) | 当前执行者 |
| 820×1180 竖屏无横向溢出 | Playwright | `tests/visual.spec.ts` | 通过 | [tablet-portrait.png](screenshots/tablet-portrait.png) | 当前执行者 |
| 竖屏知识卡为底部抽屉 | Playwright 边界与溢出检查 | `tests/visual.spec.ts` | 通过 | [portrait-knowledge-drawer.png](screenshots/portrait-knowledge-drawer.png) | 当前执行者 |
| 热点触控区和焦点环 | Playwright 计算样式 | `tests/visual.spec.ts` | 热点 ≥64×64，焦点环 ≥2px | 测试日志 | 当前执行者 |
| 减少动效 | Playwright `reducedMotion` | `tests/visual.spec.ts` | 循环动画被关闭 | 测试日志 | 当前执行者 |
| 首屏资源预算 | Playwright resource timing | `tests/performance.spec.ts` | 初始传输约 754,742 bytes | 测试日志 | 当前执行者 |
| 地球动画性能 | Playwright requestAnimationFrame 采样 | `tests/performance.spec.ts` | 60.7fps | 测试日志 | 当前执行者 |
| 浏览器清理 | 进程检查 | `pgrep` | Playwright 测试结束后无匹配进程 | 终端日志 | 当前执行者 |

## Review findings

| Finding | Severity | Resolution | Evidence |
|---|---|---|---|
| 地球热点 DOM 按钮缺少点击处理 | High | 已补充原生 click 监听并在真实浏览器复验 | CUA 验收、E2E |
| 竖屏知识卡未形成底部抽屉 | Medium | 已增加竖屏布局与滚动底部面板 | 竖屏截图与布局测试 |
| 印章槽位缺少可访问名称 | Low | 已增加 `role=listitem` 和逐项 `aria-label` | 组件代码 |
| 独立专家内容审校和真实儿童测试尚未完成 | Medium | 列为上线前人工验收项 | Not verified |

## Risk-specific checks

- Functional: 12 个知识点数据校验、内容卡、语音、互动、印章、天空模式和家长入口均通过自动测试。
- Interface/contract: 内容 Zod Schema、资源路径和本地进度版本为唯一契约；无服务端接口。
- Regression: 当前为首版空仓实现，无历史功能回归面。
- Security: 无账号、无外部运行时字体、无追踪脚本；静态 PWA，核心请求均为本地资源；`pnpm audit --prod --audit-level high` 未发现已知漏洞。
- Performance: 初始传输约 755KB；PWA 预缓存约 3.75MiB；采样 60.7fps。
- Accessibility / UX / AX: 大触控区、焦点环、减少动效、字幕、ARIA 标签和键盘操作已覆盖；未做真人屏幕阅读器测试。
- Data migration / rollback: 仅本地进度版本 1；回滚为切换上一静态构建和对应 Service Worker 缓存。
- ML evaluation / drift: 不适用。

## Not verified

- iPadOS Safari 真机离线安装与 WebGL 性能。
- Android Chrome 真机兼容性。
- 3–5 名目标儿童的人工可用性观察。
- VoiceOver / TalkBack 等真实辅助技术测试。
- 真实儿童科普专家终审。
- 线上 HTTPS 部署、域名、缓存头和回滚演练。

## Rollback

- Backup/path: 保留上一版本静态 `dist/` 目录。
- Restore command: 将静态目录切回上一稳定版本，并回退 Service Worker 缓存版本。
- Restore test: 尚未在线上环境演练。
- Remaining risk: 线上平台未知，缓存头和部署目录策略待确认。

## Release decision

- [ ] Ready
- [x] Ready with limitations
- [ ] Blocked
