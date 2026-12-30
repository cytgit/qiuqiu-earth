# 科学图层面板下移与返回提示重排验收记录

- 日期：2026-12-29
- 结论：通过

## 实现

- 新增 `.earth-bottom-stack`，统一承载科学图层面板和“缩小地球返回日地月”提示。
- 科学图层面板贴近视口底边，桌面与竖屏默认底距 `8px`。
- 返回提示位于面板正上方，两者默认间距 `8px`，不再与面板重叠。
- 选中知识点或引导时仍隐藏科学图层面板，返回提示继续显示。
- 科学图层开关、来源说明、返回动画、知识卡和地球渲染逻辑保持不变。

## 验证

| 项目             | 结果                               |
| ---------------- | ---------------------------------- |
| 桌面面板底距     | 通过，约 `8px`                     |
| 提示到面板间距   | 通过，约 `8px`                     |
| 指示器与面板重叠 | 无                                 |
| 桌面横向溢出     | 无                                 |
| 平板横向溢出     | 无                                 |
| 竖屏横向溢出     | 无                                 |
| Vitest           | 当前工作区 `89/89`；提交树 `87/87` |
| Playwright       | 全量 `45/45`                       |
| 洋流性能         | `currentGridFps=57.3`              |
| 风场性能         | `windGridFps=57.3`                 |
| 构建             | 通过                               |

视觉截图：

- [桌面](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/ipad-landscape.png)
- [平板](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/tablet-4x3.png)
- [竖屏](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/tablet-portrait.png)

项目仍未线上部署。
