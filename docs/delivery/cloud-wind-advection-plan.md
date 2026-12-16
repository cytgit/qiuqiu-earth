# 云层风场驱动实施计划

**Goal:** 让云层使用统一 GFS 快照中的 700hPa 风场进行有界、连续的运动，并在界面完成时间标注与 Open-Meteo 署名。

---

### Task 1: 风纹理与 Shader

- [x] 编码 700hPa U/V 为 RG DataTexture。
- [x] 正确定义南北行和经度环绕。
- [x] 实现两相有界流图采样。
- [x] 按 `cos(latitude)` 修正经度位移。

### Task 2: 场景接入

- [x] 加载 `gfs-wind-snapshot.json`，与风场粒子共享同一 `windSource`。
- [x] 将 700hPa 风纹理接入云层材质。
- [x] 增加 `data-cloud-wind`、日期和运动模式属性。
- [x] 减少动效模式保持静止。

### Task 3: 合规与状态

- [x] 状态文案显示同快照风场时间、云层 700hPa 高度和 Open-Meteo 署名。
- [x] 增加 Open-Meteo CC BY 4.0 可点击署名。
- [x] 保持链接键盘焦点可见。

### Task 4: 验证

- [x] 数据纹理首点和南北行测试。
- [x] Shader 契约测试，禁止无界 UV flow。
- [x] 浏览器截图检查云层运动。
- [x] 风场与云层同时开启性能测试。
- [x] 全量 Vitest 和 Playwright。
- [x] 仅本地提交，不推送。
