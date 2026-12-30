# 地球返回动画与面板细节验收记录

- 日期：2026-12-30
- 结论：通过

## 实现

- 普通模式“缩小地球返回日地月”镜头动画由 `720ms` 放慢到 `1050ms`。
- 减少动态效果模式继续使用 `140ms`，自动返回阈值和手势取消逻辑不变。
- 图层卡片最小高度压缩到 `42px`，图标缩小到 `14px`，内边距和间距同步收紧。
- 五个图层卡片继续保持整卡 `role=switch`、`aria-checked`、键盘焦点和禁用态。
- 数据来源入口迁移到科学图层面板外右上侧，并随内容变化由 `EarthGlobe` 同步给 `App`。
- 数据来源入口字号调整为 `10px`，图标 `12px`；展开面板字号也为 `10px`。
- 完整来源和许可证链接保留。

## 验证

| 项目             | 结果                               |
| ---------------- | ---------------------------------- |
| 普通返回动画     | `1050ms`                           |
| 减少动态返回动画 | `140ms`                            |
| 图层卡片高度     | `≤ 42px`                           |
| 数据来源字号     | `10px`                             |
| 数据来源位置     | 面板外右上方，右边缘对齐           |
| 来源展开和许可证 | 通过，全部链接可见                 |
| 返回按钮点击     | 通过，进入现有返回流程             |
| Vitest           | 当前工作区 `89/89`；提交树 `87/87` |
| Playwright       | 全量 `45/45`                       |
| 洋流性能         | `currentGridFps=56.0`              |
| 风场性能         | `windGridFps=49.3`                 |
| 构建             | 通过                               |

视觉截图：

- [桌面地球页](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/ipad-landscape.png)
- [平板地球页](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/tablet-4x3.png)
- [竖屏地球页](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/tablet-portrait.png)

项目仍未线上部署。
