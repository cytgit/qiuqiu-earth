# 云层高度风场数据实施计划

**Goal:** 离线保存 GFS `850/700/500 hPa` 云层高度风场快照。

**Architecture:** 新增 `cloud-wind.json`，复用现有 `EarthWindVectorGrid` 双线性采样契约；本轮仅增加数据，不改变云图渲染。

---

### Task 1: 数据生成

- [x] 新增 `scripts/fetch_cloud_wind.py`。
- [x] 请求 Open-Meteo GFS 三层风速与风向。
- [x] 将气象来向转换为 U/V 运动分量。
- [x] 使用 0.01m/s 整数缩放保存。

### Task 2: 契约与验证

- [x] 新增 `EarthCloudWindData`、`EarthCloudWindLayer` 类型。
- [x] 测试三层 `36 × 18` 网格、648 点长度和首点值。
- [x] 测试许可证、署名和时间字段。
- [x] 资源测试确认 `cloud-wind.json` 存在。

### Task 3: 文档

- [x] 记录 Open-Meteo CC BY 4.0、模型、快照时间和体积。
- [x] 明确 10° 分辨率与非实时边界。
- [x] 记录下一步云层驱动方式与界面署名要求。

### Task 4: 验证与本地提交

- [x] 全量 Vitest、TypeScript、生产构建和 PWA。
- [x] 仅本地提交，不推送。
