# GitHub Pages 在线预览验收记录

- 日期：2026-12-30
- 目标地址：`https://cytgit.github.io/qiuqiu-earth/`
- 当前结论：本地验证通过，待推送和线上部署

## 已实现

- Vite 支持通过 `VITE_BASE_PATH` 切换站点根路径和仓库子路径。
- 新增公共资源路径工具，统一处理根路径与 `/qiuqiu-earth/` 子路径。
- 科学数据 fetch、地球纹理、太空纹理、场景图片、音频和拼图素材均改为 base-aware 地址。
- PWA 的 `start_url`、`scope` 和图标同步使用 Pages 子路径。
- CI 拆分为静态检查 Job 和两个 Playwright shard。
- CI Playwright 单测超时提高到 `150s`，断言超时提高到 `20s`。
- GPU 依赖的自动返回动画用例保留本地验收，在 CI 中跳过并记录原因。
- 新增 Pages 工作流，CI 在 `master` 成功后自动部署，也支持手动触发。

## 本地验证

| 项目                          | 结果                                             |
| ----------------------------- | ------------------------------------------------ |
| 默认根路径 build              | 通过                                             |
| `/qiuqiu-earth/` 子路径 build | 通过                                             |
| Vitest                        | 当前工作区 `92/92`；提交树 `90/90`               |
| Playwright                    | `45/45`                                          |
| CI shard 1                    | `18 passed`，`8 skipped`                         |
| CI shard 2                    | `18 passed`，`1 skipped`                         |
| PWA manifest                  | `start_url`、`scope` 和图标均为 `/qiuqiu-earth/` |
| 子路径 HTML/CSS/JS            | 均带 `/qiuqiu-earth/` 前缀                       |
| 子路径纹理、图标、科学数据    | 均返回 HTTP `200`                                |
| 子路径浏览器冒烟              | 无页面错误、无失败请求                           |
| 工作流 YAML 语法              | 通过                                             |

## 待完成

- 推送包含 Pages 工作流的提交。
- 在 GitHub 仓库设置中将 Pages 发布源设为 `GitHub Actions`。
- 等待 CI 静态检查和两个浏览器 shard 成功。
- 等待 Pages 部署成功。
- 执行线上首屏、资源、PWA 和科学图层冒烟并更新最终结论。
