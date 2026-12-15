# Agent Run Ledger

## Run summary

- Goal: 从 GitHub 调研、产品设计到可离线 PWA 首版实现与本地验收。
- Start/end: 2026-12-12 17:39–19:13（Asia/Shanghai）。
- Coordinator: Codex 当前线程。
- Harness/model: deepseek-v4.1-flash-1017，个人交付 Harness。
- Task panel ID: `9d65da85fcee`。

## Agents and roles

| Agent/role | Deliverable | Write set | Parallel lane | Outcome |
|---|---|---|---|---|
| Coordinator / Implementer | 调研、设计、实现、测试、验收、合并 | 全项目 | 主链 | 完成本地首版并合并 master |
| Verifier | Vitest、Playwright、截图、性能 | `tests/`、`docs/delivery/` | 主链 | 通过 |

未启用子代理：用户未明确授权委派，且当前实现可按顺序完成。

集成结果：实现分支已合并到 `master`，合并提交 `8cf7d7c`，随后补充减少动效测试稳定性提交 `4433c54`，临时分支已删除。

## Budget

- Parallel workers: 1
- Retries used: 3 次工程重试（pnpm 网络中断、Playwright 热点测试策略、Vitest 误收集 E2E 文件）
- Wall-clock time: 约 1 小时 34 分钟
- Token/cost estimate: 未单独计量
- Stop conditions triggered: 无

## Changes

- Files/services: React/Vite/TypeScript 前端、静态 PWA、12 个知识点、12 张本地插画、12 条本地中文语音。
- Interfaces/config: Zod 内容 Schema、本地进度 `earth-spin:progress:v1`、PWA manifest、Service Worker。
- Data/migrations: 仅本地进度版本 1，无服务端迁移。
- Documentation: 设计、实施计划、交付计划、验收证据、发布说明、后续优化项和 README。

## Evidence

- Tests: Vitest 22 项通过；Playwright 11 项通过。
- Review: 完成占位扫描、差异检查、触控/焦点/响应式/离线/安全基线复核；未启用独立子代理评审。
- Browser/visual: 1180×820、1024×768、820×1180 截图；无横向溢出；竖屏底部抽屉通过。
- Performance/security: 初始传输约 755KB；地球采样 60.7fps；无账号、埋点、外部运行时字体。
- Deployment/health: 尚未部署。
- Rollback: 静态版本目录回退方案已写入发布说明；未线上演练。

## Incidents and lessons

- Failure: pnpm registry 下载慢并一次中断。
- Root cause: 当前网络吞吐不稳定。
- Recovery: 恢复安装并使用较低网络并发度。
- Prevention: 依赖缓存与锁文件已保留。
- Reusable update: 慢网环境先使用已有 pnpm store。

- Failure: 地球热点没有绑定点击处理。
- Root cause: DOM 热区只创建视觉节点，未注册事件监听。
- Recovery: 增加 click 监听并用真实浏览器重新验收。
- Prevention: 对动态 DOM 图层增加真实交互 E2E。
- Reusable update: 第三方 WebGL HTML 图层不得只依赖 React 树事件。

- Failure: Playwright 点击动态热点时偶发命中动画中的旧位置。
- Root cause: 相机飞行动画会持续重排 WebGL HTML 层。
- Recovery: 自动测试使用 `dispatchEvent('click')` 验证业务事件，真实手势由 CUA 验收。
- Prevention: 动态图层业务测试与视觉手势测试分层执行。
- Reusable update: 对持续动画的 WebGL 热区优先使用稳定的 DOM 事件断言。

## Follow-up

- [ ] 确认线上静态托管环境并部署 HTTPS 版本。
- [ ] 在 iPadOS Safari 和 Android Chrome 真机完成离线与性能验收。
- [ ] 完成真实儿童可用性观察。
- [ ] 完成儿童科普专家内容终审。
- [ ] 完成 VoiceOver / TalkBack 人工测试。


## v0.1.1 interaction redesign

- Trigger: 用户反馈热点标签不可点击、动画弱、天空不是星空、三选一不符合不识字儿童预期。
- Research: 补做 GitHub 代码级参考，见 `github-code-reference.md`。
- Changes: React 热点覆盖层、12 个 drag-to-target 任务、全屏星空、拖拽磁吸与完成反馈、动画增强。
- Verification: Vitest 25 项、Playwright 13 项通过；首屏约 759,853 bytes；60.7fps。
- Commit: `d0585e6`。
- Remaining: 真机、儿童观察、辅助技术人工测试和线上部署。


## v0.1.2 cosmic entrance

- Trigger: 用户要求把主入口改为太阳—地球—月球系统，地球进入当前主页，太阳和月球进入各自知识任务，并要求更真实的 3D 星空与自转公转模拟。
- Research: 补查上海天文馆“家园”展区公开资料，记录在 `shanghai-astronomy-reference.md`。
- Changes: Three.js 三星系统、程序化星空、球面纹理、自转/公转、暂停与重置视角、地球主页往返导航、地球自转知识点。
- Verification: Vitest 26 项、Playwright 15 项通过；首屏约 1.15MB；60.7fps。
- Commit: `c9ba4f8`。
- Deployment: 用户明确接受暂不线上部署。


## v0.1.3 solar activity and day-night

- Trigger: 用户要求太阳具有耀斑而不是黄色球，并要求地球公转时明显模拟白天与黑夜。
- Changes: 程序化太阳颗粒、日冕、7 组日珥、周期性粒子耀斑；地球昼夜双纹理 Shader、城市灯光、实时太阳方向。
- Verification: Vitest 26 项、Playwright 15 项通过；首屏约 1.42MB；60.7fps。
- Commit: `6034971`。
- Remaining: 真机、儿童观察、辅助技术人工测试和线上部署。


## v0.1.4 realistic sun

- Trigger: 用户认为太阳效果过于抽象，要求 Three.js 呈现更真实的太阳。
- Changes: FBM 颗粒表面、边缘变暗、Shader 日冕、12 组细薄日珥、增强耀斑粒子和 HDR Bloom。
- Verification: Vitest 26 项、Playwright 15 项通过；首屏约 1.42MB；60.7fps。
- Commit: `bff2f02`。
- Remaining: 真机、儿童观察、辅助技术人工测试和线上部署。


## v0.1.5 realistic photosphere rebuild

- Trigger: 用户复核截图后指出旧版仍不像真实太阳表面，要求继续重做。
- Research: 检查 Solar Wanderer（MIT）`src/scene/sun.js` 和 Solar System Scope 太阳纹理（CC BY 4.0），记录在 `github-code-reference.md` 与 `space-assets.md`。
- Changes: 真实纹理结构、平均亮度归一、暖白色温、五阶临边昏暗、`r^-2.5` K 日冕、等离子日珥、局部耀斑、`OutputPass` 与低强度 Bloom。
- Verification: Vitest 26 项；Playwright 15 项；首屏 1,681,256 bytes；60.7fps；三种视口无横向溢出；离线与暂停回归通过。
- Commit: `c892b60`。
- Remaining: 真机、儿童观察、辅助技术人工测试和线上部署。


## v0.1.6 unified sans-serif typography

- Trigger: 用户指出品牌标题楷体不符合参考图，要求全页面移除并统一为无衬线字体。
- Changes: 合并字体令牌为系统无衬线字体栈；删除楷体、宋体和 WenKai 回退；品牌标题字重改为 600；新增 Playwright 计算字体检查。
- Verification: Vitest 26 项；Playwright 16 项；首屏 1,681,227 bytes；60.7fps；主场景、太阳知识卡、印章册和地球主页均无楷体或宋体。
- Commit: `6d2a5a5`。
- Remaining: 真机、儿童观察、辅助技术人工测试和线上部署。


## v0.1.7 PWA auto-update repair

- Trigger: 用户刷新后仍看到楷体，确认本地服务器已返回新 CSS，问题来自旧 Service Worker 长期 waiting。
- Root cause: `registerType: 'prompt'` 未实现更新提示，新 SW 不执行 `skipWaiting`，旧缓存持续接管导航。
- Changes: 切换 `autoUpdate`；启用 `skipWaiting`、`clientsClaim`；新增 PWA 更新契约测试。
- Migration: 旧 prompt 客户端需最后刷新一次；之后进入自动更新链路。
- Verification: Vitest 26 项；Playwright 17 项；旧 SW + 楷体缓存升级模拟通过；首屏 1,681,228 bytes；60.7fps。
- Commit: `acb7487`。
- Remaining: 真机、儿童观察、辅助技术人工测试和线上部署。


## v0.2.0 scene-based wildlife learning

- Trigger: 用户要求知识卡进入主场景互动，天体暂停并出现缺失目标，拖入后恢复；随后重构地球内容分类并扩充标志性物种。
- Design: C 方案双模场景舞台、真实照片背景、同形拼图缺口、完成后碎片消失与观察模式。
- Research/assets: 18 张 Wikimedia Commons/公有领域动物照片、15 条新增语音、21 卡内容模型。
- Changes: SceneObjectTray、PhotoDioramaScene、EarthExperimentScene、SkyOrrery 缺失状态、21 枚印章、旧进度过滤、主题分类移除。
- Verification: Vitest 33 项；Playwright 18 项；首屏 1,686,902 bytes；60.7fps；PWA 55 项，约 10,340.72KiB。
- Commit: `3689157`。
- Remaining: 真机、儿童观察、辅助技术、专家终审；多数拖动物替换为摄影抠图；更多物种专属完成动画。


## v0.2.1 photographic cutouts

- Trigger: 用户要求把 18 个动物拖动物继续逐张替换为摄影抠图。
- Changes: macOS Vision 前景蒙版、透明 WebP、真实照片裁切、同形暗色缺口和摄影物体托盘。
- Verification: Vitest 34 项；Playwright 18 项；首屏 1,687,307 bytes；60.7fps；PWA 72 项，约 11,113.04KiB。
- Remaining: 少量边缘手工修边、真机、儿童观察、辅助技术和专家终审。


## v0.2.2 earth-country exploration

- Trigger: 用户要求地球场景去除暖色背景，并与深青星空主场景统一；每个国家可点击、高亮、语音播报国名，同时保留国家内容入口。
- Design: `docs/superpowers/specs/2026-12-13-earth-country-interaction.md`。
- Changes: 地球页深青视觉、提亮且不透明的实体地球、初始相机放大、177 国中文映射、WebGL 与 2D 国家选择、原生全国选择器、选中抬升高亮、`zh-CN` 语音播报、进入国家入口、PWA 启动色同步。
- Verification: Vitest 44 项；Playwright 23 项通过，覆盖真实球体国家点击、2D 键盘选择、全国选择器、三视口、竖屏国家卡片边界和背面热点隐藏。
- Remaining: 国家详情内容、真机语音音色和辅助技术人工测试。


## v0.3.0 realistic cosmic Earth

- Trigger: 用户指出宇宙场景地球外层蓝色圆环粗糙，并希望达到接近太阳的真实地球环境。
- Root cause: 固定 `BackSide MeshBasicMaterial` 大气壳，均匀青色和固定透明度形成塑料圈。
- Changes: Fresnel 大气 Shader、真实白天/夜光/云层/法线/海洋高光五张贴图、昼夜与海面高光合成、相对漂移云层、纹理下载脚本。
- Verification: Vitest 49 项；Playwright 25 项；首屏 2,990,126 bytes；60.7fps；PWA 80 项，约 13,316.93KiB。
- Remaining: Three.js 示例纹理商用许可复核、移动端纹理压缩、真机大气质量检查。


## v0.3.1 softer daylight

- Trigger: 用户要求关闭海洋镜面高光，并降低昼面塑料感、继续提高亮度。
- Changes: 删除海洋高光 Shader、uniform、贴图加载和打包素材；法线扰动降至 0.22；移除地表内部边缘加光；降低云层纯白强度；昼面改为平滑包裹光照并提高环境光底值；增加高光压缩、极地冷色修正和极区云层衰减。
- Verification: Vitest 49 项；Playwright 25 项；首屏 2,769,626 bytes；60.7fps；PWA 81 项，约 13,176.39KiB。
- Remaining: Three.js 示例纹理商用许可复核和真机视觉检查。


## v0.3.1 multi-region solar flares

- Trigger: 用户要求耀斑间隔保持固定，但在若干活动区之间轮换，并注意可见性、避开两极。
- Changes: 4 个低纬活动区、8.6 秒固定轮换、相机朝向筛选、耀斑方向/弧/辉光/粒子同步重建，以及可测试的活动区状态属性。
- Verification: Vitest 49 项；Playwright 26 项；首屏 2,770,325 bytes；60.7fps；PWA 79 项，约 13,046.67KiB。
- Remaining: 真机太阳活动视觉检查与线上部署。


## v0.3.2 staggered solar bursts

- Trigger: 用户希望参考视频的持续活动强度，并明确要求 4 个错开的活动区各一个粒子喷发簇。
- Changes: 6 个独立活动区槽位、每槽 76 个粒子/3 条耀斑弧/辉光；运行时在 `±60°` 内随机生成可见低纬活动区，1.433 秒错峰，4.2 秒持续，并避开当前重叠区。
- Verification: Vitest 49 项；Playwright 26 项；首屏 2,772,129 bytes；61.3fps；PWA 79 项，约 13,053.77KiB。
- Remaining: 真机视觉确认和线上部署。


## Unreleased home city lights breathing

- Trigger: 用户反馈家园地球城市灯光粗糙，希望出现万家灯火式星点，并明确要求微弱、非同步的呼吸感。
- Diagnosis: 旧实现为 1,800 个 `0.9°` 粗粒度簇点，每个点内部重复 5 个卫星光斑，叠加较强 Bloom 后形成块状白团。
- Changes: 修正南北纬反向映射；按 `0.15°` 空间分区提取 28,000 个真实亮像素点，坐标保留 `0.001°` 并施加确定性亚像素抖动，增加尺寸扰动；夜间底图不叠加城市亮斑，Bloom 为 `0.14/0.12/1.0`；保留 4.3–7.4 秒非同步呼吸。
- Verification: Vitest 52 项；全量 Playwright 27 项；首屏 2,771,775 bytes；61.3fps；PWA 79 项，约 15,066.29KiB；陆地命中率 92.93%，10 个代表城市最近灯点均不超过 14.2km，固定 `0.05°` 格点仅剩 10/28,000。
- Artifact: `docs/delivery/screenshots/earth-city-lights-real-cities.png`。
- Remaining: iPadOS Safari / Android Chrome 真机视觉确认；本轮按项目规则未线上部署。
