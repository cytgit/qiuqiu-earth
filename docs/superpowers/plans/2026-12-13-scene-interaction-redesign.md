# 场景化知识卡与 18 种动物 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 21 张知识卡改为“缺失同形缺口 → 拖入真实物体 → 场景恢复”的场景互动，并完成地球页生物内容重构。

**Architecture:** 使用统一 `scene` 数据和 `SceneInteractionController` 驱动照片场景与 3D 天体场景。地球页只保留生物热点和地球自转；月球、太阳与地球自转继续使用 Three.js，18 种动物使用真实背景与 2.5D 缺口。

**Tech Stack:** React 19、TypeScript、Three.js、react-globe.gl、Zod、Vitest、Playwright、Vite PWA。

---

### Task 1: 数据模型与内容迁移

**Files:**
- Modify: `src/content/schema.ts`
- Modify: `src/content/spots.ts`
- Test: `src/content/spots.test.ts`
- Test: `src/content/validate-content.test.ts`
- Test: `src/lib/progress.test.ts`

- [ ] 写失败测试：断言内容总数为 21；18 种动物都有 `scene.kind === 'photo-diorama'`、同形 `target.shape` 和 `object.imageSrc`；地球自转、月球、太阳分别使用 `earth-experiment`、`celestial`；旧 6 个 ID 不存在。
- [ ] 运行 `pnpm test src/content/spots.test.ts src/content/validate-content.test.ts src/lib/progress.test.ts`，确认因 `scene` 字段缺失和旧内容仍存在而失败。
- [ ] 在 `schema.ts` 增加 `section: 'earth' | 'sky'`、`scene`、`object.imageSrc`、`target.shape` 和 `targetKey`，删除 `themeOrder`、`themeLabels` 和旧 `directManipulationSchema`。
- [ ] 将 `spots.ts` 改为 18 种动物 + 地球自转 + 月球 + 太阳；删除火山、雨林、海洋、恐龙、最早的人类、远古海洋生命。
- [ ] 为 18 个动物写入 `location`、真实背景、缺口坐标、形状、拖入对象、完成效果、来源、印章和审核状态。
- [ ] 运行 `pnpm test src/content/spots.test.ts src/content/validate-content.test.ts src/lib/progress.test.ts`，预期全部通过。
- [ ] 提交：`git commit -m "feat: reshape earth content around wildlife"`

### Task 2: 本地素材与音频

**Files:**
- Create: `scripts/fetch_scene_assets.py`
- Create: `public/scenes/*.webp`
- Create: `public/cutouts/*.webp`
- Modify: `scripts/generate_audio.py`
- Modify: `src/content/assets.test.ts`
- Modify: `docs/delivery/space-assets.md`（或拆分 `scene-assets.md`）

- [ ] 写失败资源测试：21 个 `spot.scene.background.src`、21 个 `spot.interaction.object.imageSrc`、21 个音频文件均存在。
- [ ] 运行 `pnpm test src/content/assets.test.ts`，确认资源缺失时失败。
- [ ] 实现 `fetch_scene_assets.py`：从已记录的 Wikimedia Commons/公有领域素材下载并裁切为 1600×1000 WebP，写入 `public/scenes/`；下载/生成透明物体写入 `public/cutouts/`；输出 `docs/delivery/scene-assets.md` 的来源、作者、许可证和哈希。
- [ ] 更新 `generate_audio.py`，保留已有 6 条音频，新增 15 种动物的中文讲解。
- [ ] 运行素材脚本和音频脚本；检查单图 ≤250KB、单抠图 ≤60KB，总体素材 ≤7MB。
- [ ] 运行 `pnpm test src/content/assets.test.ts`，预期通过。
- [ ] 提交：`git commit -m "feat: add local wildlife scenes and narration"`

### Task 3: 统一场景互动组件

**Files:**
- Create: `src/components/scenes/SceneStage.tsx`
- Create: `src/components/scenes/PhotoDioramaScene.tsx`
- Create: `src/components/scenes/SceneObjectTray.tsx`
- Create: `src/components/scenes/SceneInteractionContext.tsx`
- Delete: `src/components/knowledge/InteractionPrompt.tsx`
- Test: `src/components/scenes/SceneObjectTray.test.tsx`
- Test: `src/components/scenes/PhotoDioramaScene.test.tsx`

- [ ] 写失败测试：点击物体再点击同形目标完成任务；完成后托盘显示“已拼好”且拖动物体消失；点击“再玩互动”恢复缺口，但不重复增加印章。
- [ ] 运行 `pnpm test src/components/scenes/SceneObjectTray.test.tsx src/components/scenes/PhotoDioramaScene.test.tsx`，确认组件不存在时失败。
- [ ] 实现上下文状态 `idle | picked | dragging | complete`；物体和目标共享 `aria-label`、`data-scene-target` 和同一 `shape`。
- [ ] `SceneObjectTray` 负责 Pointer Events、点击替代路径、固定定位拖拽幽灵和完成回调。
- [ ] `PhotoDioramaScene` 负责真实背景、暗色同形缺口、吸附高亮、完成粒子/波纹和 `prefers-reduced-motion`。
- [ ] 运行两个组件测试，预期通过。
- [ ] 提交：`git commit -m "feat: add puzzle scene interaction engine"`

### Task 4: 知识卡与 App 集成

**Files:**
- Modify: `src/components/knowledge/KnowledgePanel.tsx`
- Modify: `src/app/App.tsx`
- Modify: `src/components/globe/EarthGlobe.tsx`
- Modify: `src/components/globe/WorldMapFallback.tsx`
- Test: `src/components/knowledge/KnowledgePanel.test.tsx`
- Test: `src/app/App.test.tsx`

- [ ] 写失败测试：地球页无主题筛选；18 个动物和地球自转同时存在；打开动物卡后主场景进入缺口态；完成后恢复；已完成卡片默认观察模式。
- [ ] 运行 `pnpm test src/components/knowledge/KnowledgePanel.test.tsx src/app/App.test.tsx`，确认旧主题和旧拖拽组件导致失败。
- [ ] 删除主题状态、主题 Dock 和 `SpotArtwork`；保留“宇宙”返回按钮。
- [ ] App 维护 `sceneVisitState`：`missing | complete | review`，并将暂停、选择、完成、再玩和关闭动作传给场景与知识卡。
- [ ] `KnowledgePanel` 移除旧插画和旧 `InteractionPrompt`，显示地点、音频、问题、事实、来源、物体托盘和“再玩互动”。
- [ ] 地球热点改为照片徽章；地球自转使用独立轴形图标；热点保持 64×64px。
- [ ] 运行组件和 App 测试，预期通过。
- [ ] 提交：`git commit -m "feat: integrate scene cards into app"`

### Task 5: 3D 天体缺失与恢复

**Files:**
- Modify: `src/components/cosmos/SkyOrrery.tsx`
- Test: `tests/earth-explorer.spec.ts`
- Test: `tests/visual.spec.ts`

- [ ] 写失败 E2E：打开月球卡后月球隐藏、轨道缺口出现；完成前公转暂停；拖入后月球恢复并继续公转。太阳卡同理，并验证地球夜面。
- [ ] 运行 `pnpm exec playwright test tests/earth-explorer.spec.ts -g "moon missing|sun missing"`，确认失败。
- [ ] `SkyOrrery` 增加 `missingBody`、`challengeComplete`、`picked`、`onSceneTargetClick`；隐藏对应球体并投影同形 DOM 缺口。
- [ ] 完成后恢复球体与动画；关闭未完成卡恢复原状；减少动效时保持暂停。
- [ ] 运行指定 E2E，预期通过。
- [ ] 提交：`git commit -m "feat: restore celestial bodies through scene puzzle"`

### Task 6: 印章、进度与旧数据

**Files:**
- Modify: `src/components/stamps/StampBook.tsx`
- Modify: `src/lib/progress.ts`
- Test: `src/components/stamps/StampBook.test.tsx`
- Test: `src/lib/progress.test.ts`

- [ ] 写失败测试：印章册显示 21 格；已删除旧 ID 被过滤；仍存在的 6 个旧 ID 保留；重复完成不增加印章。
- [ ] 运行 `pnpm test src/components/stamps/StampBook.test.tsx src/lib/progress.test.ts`，确认 12 格硬编码和旧 ID 导致失败。
- [ ] 印章册从 `knowledgeSpots.length` 计算总数并渲染单册网格。
- [ ] 加载进度时按当前内容 ID 集合过滤；保持存储版本 `v1` 和引导完成状态。
- [ ] 运行测试并提交：`git commit -m "feat: migrate stamps to 21 discoveries"`

### Task 7: 响应式、视觉和资源验证

**Files:**
- Modify: `src/styles/global.css`
- Test: `tests/visual.spec.ts`
- Test: `tests/performance.spec.ts`
- Test: `tests/offline.spec.ts`

- [ ] 写失败浏览器测试：横屏卡片 38%/场景 62%；竖屏为底部抽屉；缺口不被抽屉遮挡；无横向溢出；全部可见文字使用统一无衬线字体。
- [ ] 运行 `pnpm test:e2e`，记录失败项。
- [ ] 完成场景、托盘、缺口、完成态、已拼好、再玩互动、减少动效和移动端样式。
- [ ] 检查图片加载失败时显示文字占位与点击替代路径。
- [ ] 运行 `pnpm test && pnpm check && pnpm build && pnpm test:e2e`，预期全部通过。
- [ ] 截图 1180×820、1024×768、820×1180，并人工检查 21 卡中至少月球、太阳、地球自转、大象、袋鼠、海洋动物场景。
- [ ] 提交：`git commit -m "style: polish responsive scene interactions"`

### Task 8: 交付文档与版本

**Files:**
- Modify: `package.json`
- Modify: `README.md`
- Modify: `docs/delivery/acceptance-evidence.md`
- Modify: `docs/delivery/release-notes.md`
- Modify: `docs/delivery/agent-run-ledger.md`

- [ ] 版本提升到 `0.2.0`。
- [ ] 更新 README 的 21 卡内容、18 种动物、场景互动和素材说明。
- [ ] 记录测试、性能、PWA 体积、截图、已确认限制和回滚点 `9431efe`。
- [ ] 运行 `git diff --check`、`pnpm test`、`pnpm build`、`pnpm test:e2e`。
- [ ] 提交：`git commit -m "docs: record scene interaction release"`

## 验收矩阵

| 需求 | 自动验证 | 人工验证 |
|---|---|---|
| 地球页无分类、18 动物 + 地球自转 | content/App 测试 | 地球截图 |
| 同形缺口与碎片消失 | 组件测试 | 三个原型场景 |
| 月球/太阳暂停、缺失、恢复 | Playwright | 宇宙截图 |
| 已完成卡观察模式与再玩互动 | 组件/E2E | 重复打开卡片 |
| 21 枚印章与旧进度过滤 | progress/StampBook 测试 | 印章册 |
| 真实背景与来源记录 | assets 测试 | 素材清单 |
| 平板横屏、竖屏、无溢出 | Playwright 三视口 | 截图 |
| 离线与 PWA | offline 测试 + build | 断网刷新 |
