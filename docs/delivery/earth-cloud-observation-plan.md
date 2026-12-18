> 2026-12-18 后续演进：已在云量接入基础上增加 Cloud Top Height 纹理通道，当前实现见 `cloud-topography-texture-plan.md`。

# NASA 云量观测内容实施计划

**Goal:** 使用 NASA GIBS MODIS Aqua 云量观测生成离线云图，并在加载失败时保留静态回退。

**Architecture:** 构建期脚本把最近完整日期与前两天的云量观测合成为灰度 PNG 和元数据；运行时只读取本地资源，云层 Shader 继续使用同一 GFS 700hPa 风场运动。

---

### Task 1: GIBS 数据生成

- [x] 从 GIBS Capabilities 自动解析 `MODIS_Aqua_Cloud_Fraction_Day` 最新日期。
- [x] 通过 WMS 获取 2048×1024 PNG。
- [x] 读取官方色板，将 101 个 RGB 色值反算为 `0–100%` 云量。
- [x] 拒绝覆盖率低于 90% 的单日数据。
- [x] 使用最近完整日期和前两天进行最新有效像素合成。
- [x] 校验合成覆盖率、未知颜色比例和纹理尺寸。

### Task 2: 本地资源与运行时

- [x] 输出 `public/textures/earth-clouds-observed-2k.png`。
- [x] 输出 `public/earth/cloud-observation.json`。
- [x] 增加 `EarthCloudObservation` 运行时校验。
- [x] 加载成功后切换云层、云影和城市灯光遮挡纹理。
- [x] 加载失败时回退 `earth-clouds-2k.jpg`。
- [x] 不新增独立图层开关。

### Task 3: 状态与说明

- [x] 状态区分云量观测、GFS 700hPa 运动场和旧背景流线。
- [x] 显示观测日期范围和 NASA EOSDIS GIBS / MODIS Aqua 署名。
- [x] 图层说明明确“三日云量合成，不是实时卫星照片”。

### Task 4: 验证与交付

- [x] 元数据、素材和 Shader 契约测试。
- [x] 正常加载与本地回退 Playwright 验收。
- [x] 自转前后截图检查云层结构和地表可辨识度。
- [x] 云层与风场同时开启性能测试。
- [x] PWA 离线测试。
- [x] 更新素材说明、第三方声明、验收证据和发布说明。
- [x] 仅本地提交，不推送。
