# 地球云层与河流视觉优化实施计划

**Goal:** 用一个 Shader 驱动的云层替换双层错位云层，并把河流与湖泊改成可区分的蓝色水体。

**Architecture:** 保留现有 Three.js 球壳与本地纹理，仅调整 `EarthGlobe` 的图层对象数量和 `earthVisuals` 的云层 Shader；河流路径颜色抽成可测试的纯函数，不改变地图数据格式。

**Tech Stack:** React 19、Three.js、react-globe.gl、Vitest、Playwright、Vite。

---

### Task 1: 固定单云层和路径调色契约

**Files:**

- Modify: `src/components/globe/earthVisuals.ts`
- Modify: `src/components/globe/earthVisuals.test.ts`

- [x] 为 `createCloudMaterial(texture)` 增加单层云 Shader，包含 `weatherWarp`、`breathing`、水平漂移和普通透明混合。
- [x] 增加 `getEarthPathColor(path)`，返回洋流、风场、湖泊、河流及河流光晕颜色。
- [x] 先写失败测试：只允许单云层契约、河流为蓝色、湖泊为蓝色、暖洋流仍为橙红色。
- [x] 运行 `pnpm vitest run src/components/globe/earthVisuals.test.ts`，确认新增测试先失败。

### Task 2: 移除第二个云球壳

**Files:**

- Modify: `src/components/globe/EarthGlobe.tsx`

- [x] 将 `SurfaceLayerKind` 改为 `atmosphereLow | atmosphereHigh | cloud`。
- [x] 只创建一个 `createCloudMaterial(globeTextures.clouds)`。
- [x] 删除 `cloudHigh` 的创建、清理、透明度、可见性和旋转逻辑。
- [x] 云层球壳半径固定为 `1.016`，云层自身不再旋转。
- [x] 增加 `data-cloud-render="single-layer"` 供浏览器测试断言。

### Task 3: 应用河流与湖泊配色

**Files:**

- Modify: `src/components/globe/EarthGlobe.tsx`
- Modify: `src/content/earthLayers.ts`

- [x] `pathColor` 改为调用 `getEarthPathColor`。
- [x] 河流核心色使用天空蓝，光晕使用低透明蓝色。
- [x] 湖泊使用深蓝色，与河流、国界区分。
- [x] “河流与湖泊”图层强调色改为蓝色。

### Task 4: 浏览器验证和截图

**Files:**

- Modify: `tests/earth-layers.spec.ts`
- Modify: `tests/visual.spec.ts`

- [x] 断言 `data-cloud-render="single-layer"`。
- [x] 开启云层和河流，保存 `output/playwright/screenshots/earth-single-cloud-river-blue.png`。
- [x] 在减少动效模式下确认云层数据属性为静态。
- [x] 运行 `pnpm test`、`pnpm check`、`pnpm format:check`、`pnpm build`、`CI=1 pnpm test:e2e`。

### Task 5: 文档与提交

**Files:**

- Modify: `docs/future-optimizations.md`
- Modify: `docs/delivery/acceptance-evidence.md`
- Modify: `docs/delivery/release-notes.md`

- [x] 在 F07 登记 NASA GIBS 优先、OpenWeatherMap 备选的实时云图方案。
- [x] 记录截图、测试结果、已知限制与回滚。
- [x] 提交本轮视觉改动和文档。
