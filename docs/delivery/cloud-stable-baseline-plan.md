# 云层稳定视觉基线回退计划

**Goal:** 恢复静态自然云图作为默认云层，并将 NASA 派生纹理隔离为实验。

---

### Task 1: 恢复稳定云层

- [x] `EarthGlobe` 恢复使用 `earth-clouds-2k.jpg`。
- [x] `createCloudMaterial` 恢复单次静态纹理采样。
- [x] 移除 NASA 云纹理的运行时加载。
- [x] 云层随地球自转，不再独立 UV 位移。
- [x] 保留单云壳、昼夜受光、极区淡出和轻微呼吸。

### Task 2: 保留风场改进

- [x] 风场粒子继续使用 GFS 700hPa。
- [x] 旧 2014 风场背景流线继续隐藏。
- [x] 风场状态和 Open-Meteo 署名保留。

### Task 3: 隔离实验资产

- [x] 删除 `public/earth/cloud-observation.json`。
- [x] 删除 `public/textures/earth-clouds-topography.png`。
- [x] 将生成脚本移动到 `scripts/experiments/`。
- [x] 实验输出改为 `experiments/nasa-cloud/`，不进入 PWA。
- [x] 移除 NASA 元数据运行时校验。

### Task 4: 验证与交付

- [x] 删除 NASA 纹理相关运行时和组件测试。
- [x] Playwright 验证静态自然云层、风场和图层开关。
- [x] 中纬度、北大西洋和极区截图复核。
- [x] 性能、PWA、离线和全量回归。
- [x] 更新素材、验收和发布文档。
- [x] 仅本地提交，不推送。
