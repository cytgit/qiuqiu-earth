# 图层卡片文字居中验收记录

- 日期：2026-12-30
- 结论：通过

## 实现

- `.earth-layer-item` 增加 `justify-content: center`。
- 卡片文字对齐改为 `text-align: center`。
- 图标与短标签作为整体水平居中。
- 卡片尺寸、间距、整卡 switch、ARIA、焦点态和响应式滚动均保持不变。

## 验证

| 项目             | 结果                                            |
| ---------------- | ----------------------------------------------- |
| 卡片内容水平居中 | 通过，三档视口中心偏差不超过 `1px`              |
| 计算样式         | `justify-content: center`、`text-align: center` |
| 整卡开关         | 通过                                            |
| 桌面/平板/竖屏   | 无新增溢出                                      |
| Vitest           | 当前工作区 `89/89`；提交树 `87/87`              |
| Playwright       | 全量 `45/45`                                    |
| 构建             | 通过                                            |

视觉截图：[桌面地球页](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/ipad-landscape.png)

项目仍未线上部署。
