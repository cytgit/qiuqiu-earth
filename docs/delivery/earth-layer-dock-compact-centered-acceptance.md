# 科学图层面板紧凑居中验收记录

- 日期：2026-12-30
- 结论：通过

## 实现

- 科学图层面板最大宽度从 `680px` 收紧到 `540px`。
- 底部组合容器使用水平居中定位，返回提示继续居中位于面板上方。
- 图层可见标签改为短标签，完整 ARIA 名称保持不变。
- 图层项高度、内边距、间距和图例字号同步压缩。
- 图层开关从 `32 × 20px` 调整为 `28 × 18px`，滑块调整为 `12px`。
- 竖屏继续使用左右 `16px` 安全边距和横向滚动，单项宽度调整为 `96px`。

## 验证

| 项目           | 结果                               |
| -------------- | ---------------------------------- |
| 桌面最大宽度   | `≤ 540px`                          |
| 水平中心偏差   | `≤ 1px`                            |
| 面板高度       | `≤ 125px`                          |
| 提示与面板间距 | 保持约 `8px`，无重叠               |
| 图层开关       | 5 个科学图层开关和昼夜开关正常     |
| 竖屏滚动       | 正常，无页面横向溢出               |
| Vitest         | 当前工作区 `89/89`；提交树 `87/87` |
| Playwright     | 全量 `45/45`                       |
| 洋流性能       | `currentGridFps=58.0`              |
| 风场性能       | `windGridFps=53.3`                 |
| 构建           | 通过                               |

视觉截图：

- [桌面紧凑面板](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/ipad-landscape.png)
- [平板紧凑面板](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/tablet-4x3.png)
- [竖屏紧凑面板](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/tablet-portrait.png)

项目仍未线上部署。
