# 洋流生命周期渐隐验收记录

- 日期：2026-12-29
- 结论：通过（仅生命周期渐隐范围）
- 说明：按用户确认，本次不增加轨迹段数，不承诺消除几何折角。

## 实现

- 动态洋流保留 `6 × 8s` 轨迹，静态流线保留 `12 × 11s`。
- 新增动态洋流生命周期透明度：前 `2.5s` 淡入，最后 `5s` 淡出。
- 轨迹和粒子头点共用同一透明度包络，并每帧更新透明度缓冲。
- 粒子进入无有效流速区域时，先冻结旧几何，平滑淡出 `0.75s`，再创建透明的新种子。
- 用户启用减少动态效果时关闭生命周期动画，洋流直接以完整透明度显示。
- CMEMS 数据、粒子数量、赤道降密因子、颜色、高度、海岸裁剪和图层顺序保持不变。

## 验证

| 项目            | 结果                               |
| --------------- | ---------------------------------- |
| 动态轨迹段数    | `6 × 8s`，未增加                   |
| 静态流线段数    | `12 × 11s`，未增加                 |
| 生命周期淡入    | `2.5s`                             |
| 生命周期淡出    | 最后 `5s`                          |
| 异常重生淡出    | `0.75s`                            |
| Vitest          | 当前工作区 `87/87`；提交树 `85/85` |
| 目标 Playwright | `25/25`                            |
| 洋流性能        | `currentGridFps=56.0`              |
| 风场性能        | `windGridFps=55.3`                 |
| 构建            | 通过                               |
| 海岸裁剪和降密  | 保持通过                           |
| 正常控制台      | 无应用错误                         |

视觉检查：

- 0.5 秒：[淡入阶段](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/current-lifecycle-fade-in-05s.png)
- 3.1 秒：[淡入完成](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/current-lifecycle-full-31s.png)
- 10.1 秒：[稳定运行](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/current-lifecycle-later-101s.png)

项目仍未线上部署。
