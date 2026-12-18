> 2026-12-18 后续决策：该方案已停用默认运行时接入并迁移到 `scripts/experiments/`，默认云层见 `cloud-stable-baseline-design.md`。

> 2026-12-18 后续修订：云纹理已改为单次采样，R/G 使用加权合成和空间羽化，B 通道改为中性值，详见 `cloud-polar-stretch-plan.md`。

# 云顶高度纹理实施计划

**Goal:** 用 Cloud Top Height 生成云顶明暗和局部起伏，替代单一白色 Cloud Fraction 贴图。

---

### Task 1: 双产品数据生成

- [x] 同时请求 `MODIS_Aqua_Cloud_Fraction_Day` 和 `MODIS_Aqua_Cloud_Top_Height_Day`。
- [x] 解析两套官方色板并映射到覆盖率与米制云顶高度。
- [x] 拒绝覆盖率不足的主日期。
- [x] 对两个通道分别执行最新有效像素三日合成。
- [x] 校验云顶高度合成覆盖率不低于 95%。

### Task 2: 纹理编码

- [x] 输出 1536×768 RGB PNG。
- [x] R 通道保存 Cloud Fraction。
- [x] G 通道保存 Cloud Top Height。
- [x] B 通道保存云顶局部起伏。
- [x] 元数据升级为版本 2。

### Task 3: Shader 与场景

- [x] 云色由云顶高度驱动，不再使用统一白色。
- [x] 云密度由覆盖率、云顶高度和局部起伏共同决定。
- [x] 增加云顶高度覆盖率与纹理通道调试属性。
- [x] 保持风场和云层统一 700hPa。
- [x] 保留静态云图回退。

### Task 4: 验证与交付

- [x] 元数据契约与 Shader 契约测试。
- [x] Playwright 云层截图和回退测试。
- [x] 性能、离线和全量回归。
- [x] 更新素材说明、验收记录和发布说明。
- [x] 仅本地提交，不推送。
