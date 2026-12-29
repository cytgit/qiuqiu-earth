# 移除大气层开关验收记录

- 日期：2026-12-29
- 结论：通过
- 范围：只移除大气层开关，科学图层面板和其余图层控制保持不变。

## 实现

- 科学图层定义移除 `atmosphere` 条目，面板不再显示“大气层图层”开关。
- 科学图层计数从 `x/6` 调整为 `x/5`，面板仍保留昼夜、云层、洋流、河流与湖泊、风场、城市灯光开关。
- `readEarthLayerState()` 无条件将 `atmosphere` 设置为 `true`，旧存储无法关闭大气。
- `toggleEarthLayer()` 对 `atmosphere` 返回固定开启状态，避免隐藏入口继续关闭大气。
- 大气 Shader、晨昏线、云层遮挡、来源署名和图层高度均未修改。

## 验证

| 项目                      | 结果                               |
| ------------------------- | ---------------------------------- |
| 科学图层面板              | 保留，计数显示 `x/5`               |
| 大气层开关                | 不存在                             |
| 其他图层开关              | 6 个开关正常工作                   |
| 旧存储 `atmosphere=false` | 仍显示为开启                       |
| 大气数据属性              | `data-atmosphere="on"`             |
| Vitest                    | 当前工作区 `89/89`；提交树 `87/87` |
| 目标 Playwright           | `25/25`                            |
| 洋流性能                  | `currentGridFps=59.3`              |
| 风场性能                  | `windGridFps=58.7`                 |
| 构建                      | 通过                               |
| 桌面/竖屏溢出             | 无                                 |

视觉截图：[earth-currents-glorys-field.png](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/earth-currents-glorys-field.png)

项目仍未线上部署。
