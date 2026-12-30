# 地球页信息层级与交互优化验收记录

- 日期：2026-12-30
- 结论：通过
- 范围：按用户选中项实施；竖屏热点裁切和图例字号本次未处理。

## 实现

- “缩小地球返回日地月”改为原生按钮，视觉高度约 `36px`，可点击触发现有返回流程。
- 返回按钮具备 hover、active、focus-visible、disabled 和 `aria-busy` 状态。
- 常驻数据来源长文改为“数据来源”折叠入口；展开后展示完整来源和许可证链接。
- 五个科学图层卡片改为整块 `<button role="switch">`，移除内部小开关和滑块。
- 卡片通过 `aria-checked`、边框、背景和文字颜色表达开关状态。
- 地球页隐藏“亲子探索”小标题，品牌标题缩至 `28px`，顶部行高收紧至 `76px`。
- 太空页、图例字号和竖屏热点定位未改动。

## 验证

| 项目                 | 结果                                    |
| -------------------- | --------------------------------------- |
| 返回按钮可点击       | 通过，进入现有返回日地月流程            |
| 数据来源默认收起     | 通过                                    |
| 数据来源展开与许可证 | 通过，链接完整可见                      |
| 整卡图层开关         | 通过，无内部小开关                      |
| 键盘与 aria 状态     | 通过，`role=switch`/`aria-checked` 正常 |
| 地球页顶部高度       | `76px`                                  |
| 品牌标题字号         | `28px`                                  |
| 桌面/平板/竖屏       | 无新增横向溢出                          |
| Vitest               | 当前工作区 `89/89`；提交树 `87/87`      |
| Playwright           | 全量 `45/45`                            |
| 洋流性能             | `currentGridFps=52.7`                   |
| 风场性能             | `windGridFps=54.0`                      |
| 构建                 | 通过                                    |

视觉截图：

- [桌面地球页](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/ipad-landscape.png)
- [平板地球页](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/tablet-4x3.png)
- [竖屏地球页](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/tablet-portrait.png)

项目仍未线上部署。
