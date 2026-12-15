# Delivery Plan

## Outcome

- User-visible result: 可安装、可离线、以可转动地球为入口的 4–6 岁亲子探索 PWA。
- Success signal: 12 个知识点可完成，首次引导可完成，离线可打开，中端平板不低于 30fps。
- Out of scope: 自由问答、实时卫星、文明时间轴、账号、课程、排名和 AI 推荐。

## Architecture references

- ADR / design: 本地过程文档，不纳入 Git
- Interfaces: `src/content/schema.ts`、`src/lib/progress.ts`、`src/lib/audio.ts`
- Data changes: 无服务端数据；本地进度 Schema 版本化。
- Rollback: 保留上一版本静态构建和服务 worker 缓存版本。

## Workstreams

| ID  | Deliverable                            | Owner/role        | Write set                                                                     | Depends on | Parallel lane    | Budget | Retry cap | Stop condition         |
| --- | -------------------------------------- | ----------------- | ----------------------------------------------------------------------------- | ---------- | ---------------- | ------ | --------- | ---------------------- |
| W1  | 工程脚手架、设计令牌、基础 UI          | Implementer       | `package.json`, `src/main.tsx`, `src/styles`, `src/components/ui`             | 无         | 主链             | 20 min | 2         | 脚手架无法启动         |
| W2  | 内容 Schema、12 条内容、进度与音频辅助 | Implementer       | `src/content`, `src/lib`                                                      | W1         | 主链             | 35 min | 2         | Schema 或内容校验失败  |
| W3  | 地球、2D 降级、知识卡、引导和天空      | Implementer       | `src/components/globe`, `src/components/knowledge`, `src/components/guide`    | W1/W2      | 主链             | 60 min | 2         | WebGL 核心流程不可用   |
| W4  | 印章、家长入口、PWA、响应式与 AX       | Implementer       | `src/components/stamps`, `src/components/parent`, `src/pwa`, `vite.config.ts` | W3         | 主链             | 30 min | 2         | 离线或核心可访问性失败 |
| W5  | 插画、语音、图标和视觉验收             | Implementer       | `public`, `src/components/artwork`                                            | W2         | 可与 W3 部分并行 | 40 min | 2         | 素材缺失或视觉不可用   |
| W6  | 单元、组件、E2E、截图和性能验证        | Verifier          | `tests`, `docs/delivery/acceptance-evidence.md`                               | W1–W5      | 主链             | 35 min | 2         | 验收矩阵失败           |
| W7  | 评审、版本和部署准备                   | Reviewer/Operator | `README.md`, `docs/delivery`, release config                                  | W6         | 主链             | 20 min | 1         | 有高严重度未解决项     |

## Acceptance matrix

| Requirement             | Verification                    | Owner    | Evidence       | Status           |
| ----------------------- | ------------------------------- | -------- | -------------- | ---------------- |
| 首次引导 30 秒内完成    | Playwright 主流程 + 人工观察    | Verifier | 截图、测试日志 | Verified locally |
| 12 个知识点可进入并返回 | 数据测试 + E2E                  | Verifier | 测试报告       | Verified locally |
| 印章刷新后保留          | 单元 + E2E                      | Verifier | 测试日志       | Verified locally |
| WebGL 不可用可降级      | 组件测试                        | Verifier | 测试日志       | Verified locally |
| 音频失败可读字幕        | 组件测试                        | Verifier | 测试日志       | Verified locally |
| 4:3/16:10 无溢出        | Playwright 截图 + overflow 检查 | Verifier | 截图           | Verified locally |
| 离线重新打开可用        | Playwright 离线测试             | Verifier | 测试日志       | Verified locally |
| 平板地球不低于 30fps    | 浏览器采样                      | Verifier | 性能记录       | Verified locally |
| 无追踪与外部字体        | 静态扫描                        | Verifier | 扫描日志       | Verified locally |
| 中文语音和字幕完整      | 内容测试                        | Verifier | 测试日志       | Verified locally |

## Rollout

- Release/version: `0.1.0`，构建产物按提交号标识。
- Migration sequence: 无服务端迁移；本地存储版本 1。
- Feature flag: 无首版功能开关。
- Monitoring: 静态站点可用性、构建版本和 PWA 缓存版本。
- Rollback trigger: 核心入口不可用、离线不可用、严重视觉或内容错误。
- Rollback command/path: 切换上一稳定静态版本，并回退 Service Worker 缓存版本。

## Approval gates

- [x] Scope approved
- [x] Architecture/impact approved
- [x] Build scope frozen
- [x] Review complete
- [x] Verification complete
- [ ] Release approved

## Progress mapping

- Task panel task ID: `9d65da85fcee`
- Session ID: `01a2699e-fa4e-7393-8e6f-40db74854762`
- Evidence directory: `docs/delivery/`
- Unverified items: 见验收证据文档

## v0.1.1 Interaction Redesign Acceptance

| Requirement            | Verification                         | Result           |
| ---------------------- | ------------------------------------ | ---------------- |
| 标签可直接点击         | Playwright label click               | Verified locally |
| 12 个知识点无选项      | Zod content test                     | Verified locally |
| 对象拖到目标完成       | Playwright pointer drag              | Verified locally |
| 天空为全屏星空         | Playwright + screenshot              | Verified locally |
| 月球拖入夜空并得印章   | Playwright + screenshot              | Verified locally |
| 无障碍先点后点替代     | Component test                       | Verified locally |
| 响应式、触控、减少动效 | Playwright visual suite              | Verified locally |
| 离线与性能             | Playwright offline/performance suite | Verified locally |

## v0.1.2 Cosmic Entrance Acceptance

| Requirement                  | Verification                  | Result           |
| ---------------------------- | ----------------------------- | ---------------- |
| 默认太阳—地球—月球 3D 主入口 | Playwright + screenshot       | Verified locally |
| 地球自转与公转、月球公转     | Movement and pause tests      | Verified locally |
| 太阳/月球知识入口            | E2E                           | Verified locally |
| 地球进入当前主页、宇宙返回   | E2E                           | Verified locally |
| 地球自转知识点和 12 印章     | Content/build tests           | Verified locally |
| 本地纹理与 PWA 离线          | Build + offline test          | Verified locally |
| 响应式、减少动效和性能       | Playwright visual/performance | Verified locally |

## v0.1.3 Solar Activity Acceptance

| Requirement                    | Verification                            | Result           |
| ------------------------------ | --------------------------------------- | ---------------- |
| 太阳颗粒表面、日冕、日珥和耀斑 | Browser screenshot + visual test        | Verified locally |
| 地球昼夜 Shader 与城市灯光     | Browser screenshot + shader integration | Verified locally |
| 公转时太阳方向变化             | Movement test + browser observation     | Verified locally |
| 暂停与减少动效                 | Playwright                              | Verified locally |
| PWA 纹理离线缓存               | Build + offline E2E                     | Verified locally |
| 性能与资源预算                 | Playwright performance                  | 1.42MB / 60.7fps |

## v0.1.4 Realistic Sun Acceptance

| Requirement            | Verification               | Result           |
| ---------------------- | -------------------------- | ---------------- |
| FBM 太阳表面与边缘变暗 | Browser screenshot         | Verified locally |
| Shader 日冕与细薄日珥  | Browser screenshot         | Verified locally |
| 周期性耀斑与 HDR Bloom | Browser + performance test | Verified locally |
| 地球昼夜模拟不回归     | Browser screenshot + E2E   | Verified locally |
| 暂停与减少动效         | Playwright                 | Verified locally |
| 离线与性能预算         | Build + Playwright         | 1.42MB / 60.7fps |
