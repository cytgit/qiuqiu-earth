# 洋流纬度翻转修复验收记录

- 日期：2026-12-28
- 问题：CMEMS 原始 latitude 为从 `-80 → 90` 的升序数组，原生成脚本按降序索引，导致洋流场南北翻转并穿过陆地。
- 结论：已修复，等待最终验收

## 修复

- `scripts/fetch_ocean_currents.py` 改为按实际 latitude 数组取最近行。
- 使用现有 CMEMS 缓存重新生成 `public/earth/ocean-currents.json`，不重新下载完整源文件。
- 输出仍为 `720 × 340`、`0.5°`、`2026-10`。
- 当前有效海洋单元仍为 175,640 个。

## 坐标回归

- 印度内陆 `22°N, 78°E`：fill，通过。
- 印度内陆 `28°N, 77°E`：fill，通过。
- 阿拉伯海 `15°N, 65°E`：有效洋流，通过。
- 孟加拉湾 `15°N, 88°E`：有效洋流，通过。
- 纬度覆盖仍为约 `-79.75° → 89.75°`。

## 验证

| 项目                     | 结果                                   |
| ------------------------ | -------------------------------------- |
| `format:check` / `check` | 通过                                   |
| Vitest                   | 当前工作区 84 项通过；提交树 82 项通过 |
| 目标 Playwright          | 25 项通过                              |
| 生产构建                 | 通过                                   |
| 洋流单层性能             | `currentGridFps=58.0`                  |
| 正常控制台               | 无应用错误                             |
| 坐标契约                 | 通过                                   |

坐标区域截图：[ocean-current-latitude-fixed-india.png](/Users/chen/Documents/Codex/qiuqiu/output/playwright/screenshots/ocean-current-latitude-fixed-india.png)

## 说明

- 修复后洋流主带位置会与之前不同；旧截图中的洋流位置不可继续作为验收依据。
- 当前工作区仍有与本任务无关的历史未提交改动，最终只提交本任务相关文件。
- 项目仍未线上部署。
