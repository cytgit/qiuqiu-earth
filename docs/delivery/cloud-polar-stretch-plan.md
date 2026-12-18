# 云层重影与拉伸修正实施计划

**Goal:** 移除云纹理双相采样重影，降低云顶高频条带，并保护极区投影。

---

### Task 1: 云层审计与采样

- [x] 确认地球场景只有一个可见云层球壳。
- [x] 确认云影和城市灯光只复用云纹理。
- [x] 移除 `phase0/phase1` 双图混合。
- [x] 改为单次 `cloudUv` 采样。
- [x] 增加有界正弦风场运动。

### Task 2: 云顶起伏低通

- [x] B 通道改为半径 4 局部对比。
- [x] 元数据升级为版本 3。
- [x] 增加 `reliefFilter` 元信息。
- [x] 降低起伏对密度与颜色的权重。

### Task 3: 极区保护

- [x] 增加 `polarDetail` 云顶高度衰减。
- [x] 增加 `polarOpacity` 云层透明度衰减。
- [x] 增加 `polarMotion` UV 位移衰减。
- [x] 增加 `data-cloud-sampling` 与 `data-polar-cloud-fade`。

### Task 4: 验证与交付

- [x] Shader 禁止双相采样契约。
- [x] 低通起伏与极区保护契约。
- [x] Playwright 云层截图。
- [x] 性能、离线和全量回归。
- [x] 更新验收与发布文档。
- [x] 仅本地提交，不推送。
