> 后续修订：地球场景当前为风云视觉一致，粒子与云层统一使用 `700hPa`；本计划中的 10m 粒子步骤保留为历史记录。

# GFS 风场统一快照实施计划

**Goal:** 用同一份 Open-Meteo GFS 快照同时驱动 10m 风场粒子与 700hPa 云层运动。

**Architecture:** 将旧的三层云层风数据升级为统一 `EarthWindSnapshot`，包含 `surface10m` 和 `850/700/500 hPa`；粒子与云层分别读取对应高度网格，但共享 `sampleDate` 和许可元信息。

---

### Task 1: 数据生成

- [x] 将脚本升级为 `scripts/fetch_gfs_wind_snapshot.py`。
- [x] 一次请求 Open-Meteo GFS 的 10m、850、700、500hPa 风速与风向。
- [x] 将气象来向转换为 U/V 运动分量。
- [x] 使用 0.01m/s 整数缩放保存统一快照。

### Task 2: 契约与运行时

- [x] 新增 `EarthWindSnapshot`，保留 `EarthCloudWindLayer` 和 `EarthWindVectorGrid`。
- [x] 加载 `public/earth/gfs-wind-snapshot.json`。
- [x] 风场移动粒子改用 `surface10m.grid`。
- [x] 云层继续使用同一快照中的 `700hPa` 网格。
- [x] 场景日期属性统一读取 `windSource.sampleDate`。

### Task 3: 状态与合规

- [x] 状态区显示统一快照时间与 `10m / 850 / 700 / 500 hPa`。
- [x] 区分旧洋流/背景流线教学数据与新快照风场粒子。
- [x] 保留 Open-Meteo CC BY 4.0 署名和链接。

### Task 4: 验证

- [x] 校验四层 `36 × 18` 网格、648 点长度和首点数值。
- [x] 校验风场粒子与云层纹理读取同一快照。
- [x] Playwright 校验 `data-wind-grid=36x18`、两个日期属性一致。
- [x] 执行视觉、性能、离线和全量回归。
- [x] 仅本地提交，不推送。
