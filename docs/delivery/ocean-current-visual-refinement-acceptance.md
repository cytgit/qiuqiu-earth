# 洋流视觉强化验收记录

- 日期：2026-12-28
- 范围：GLORYS12V1 真实洋流图层的密度、主带辨识度、暖寒层级
- 结论：通过

## 实现

- 洋流最低速度门槛：`0.01 → 0.05 m/s`
- 动态粒子：`2,000 → 2,400`
- 静态流线种子：`1,200 → 1,600`
- 静态流线：每种子 `9 → 12` 段，单步时长 `10 → 11`
- 洋流种子改为按流速加权的确定性采样，强流区域获得更高出现概率
- 弱流透明度更低，高速流更亮、更长
- 暖流与寒流颜色对比增强
- 不恢复旧路径、点击、悬停或语音交互

## 视觉结果

- 洋流单层主带明显增强，尤其在巴西—南大西洋、南极绕极流等区域形成连续流带。
- 随机弱流碎线明显减少。
- 暖流和寒流颜色可辨，速度较强的流线更亮。
- 风场、云层同时开启时，洋流位于风场和云层下方，不再抢占云层。
- 截图：[ocean-current-refined-a.png](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/ocean-current-refined-a.png)、[ocean-current-refined-all-layers.png](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/ocean-current-refined-all-layers.png)

## 验证

| 项目                     | 结果                             |
| ------------------------ | -------------------------------- |
| `format:check` / `check` | 通过                             |
| Vitest                   | 22 个文件、83 项通过             |
| Playwright 目标套件      | 25 项通过                        |
| 生产构建                 | 通过                             |
| 洋流粒子                 | 2,400                            |
| 静态流线                 | 19,200 段目标，12,717 段有效可见 |
| 洋流单层性能             | `currentGridFps=59.3`            |
| 风场单层性能             | `windGridFps=59.3`               |
| 风场+洋流双层            | 约 `61fps`                       |
| 正常控制台               | 无应用错误                       |

项目仍未线上部署。
