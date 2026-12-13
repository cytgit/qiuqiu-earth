# Acceptance Evidence

## Delivery

- Scope: 《地球转转》v0.2.0，21 张场景化知识卡、18 种动物、3D 天体缺失恢复与 21 枚印章。
- Version/commit: `v0.2.0` / `3689157`。
- Environment: macOS，Node `v24.22.3`，pnpm `10.34.9`，Vite `8.4.2`，Playwright `1.66.0`，Chrome headless。
- Deployment: 用户明确接受暂不线上部署，本次仅本地交付。
- Date: 2026-12-13。

## Evidence

| Requirement | Method | Result | Artifact |
|---|---|---|---|
| 地球页移除旧分类 | 内容测试 + Playwright | 无“只看…”分类按钮，19 个热点直接显示 | 测试日志、Earth 截图 |
| 18 种动物全部进入内容清单 | Vitest | 21 张卡片，18 种动物 + 地球自转 + 月球 + 太阳 | `src/content/spots.test.ts` |
| 动物使用真实场景背景 | 资源测试 + 截图 | 18 张本地场景照片存在，资源校验通过 | `public/scenes/`、`scene-assets.md` |
| 拖动物与目标使用同形缺口 | 组件测试 + 浏览器 | 物体与缺口共享 shape，拖入后缺口消失 | `SceneObjectTray.test.tsx`、`PhotoDioramaScene.test.tsx` |
| 完成后拖动物消失 | 组件测试 + 截图 | 托盘显示“已拼好”，不重复显示拖动物 | Elephant 完成截图 |
| 已完成卡片默认观察 | 组件测试 | 显示“已完成观察”，点击“再玩互动”才重新挑战 | `KnowledgePanel.test.tsx` |
| 月球缺失与恢复 | Playwright | 月球隐藏、轨道缺口出现；补齐后恢复运行 | `tests/earth-explorer.spec.ts` |
| 太阳缺失与恢复 | 浏览器实测 | 太阳隐藏、地球变暗；补齐后太阳与昼夜恢复 | Sun 场景截图 |
| 地球自转互动 | 浏览器实测 | 轴线缺口和旋转环可补齐，完成后地球恢复自转 | Earth-rotation 截图 |
| 海洋动物场景 | Playwright | 蓝鲸卡完成缺口互动并获得成功反馈 | 新增 E2E |
| 21 枚印章 | Vitest + 浏览器 | 印章册 21 格，旧 6 个 ID 不显示 | `StampBook.test.tsx` |
| 旧进度兼容 | Vitest | 过滤退役 ID，保留仍然存在的 ID 和引导状态 | `progress.test.ts` |
| 三视口无横向溢出 | Playwright | 1180×820、1024×768、820×1180 通过 | 三视口截图 |
| 统一无衬线字体 | Playwright | 所有可见文字使用统一字体栈 | 字体测试 |
| 离线重新打开 | Playwright | 通过，场景与音频进入 PWA 预缓存 | 离线测试 |
| 首屏资源预算 | Performance test | 1,686,902 bytes | 测试日志 |
| 动画性能 | requestAnimationFrame | 60.7fps | 测试日志 |
| 单元/组件测试 | Vitest | 33 项通过 | 测试日志 |
| 真实浏览器测试 | Playwright | 18 项通过 | 测试日志 |
| 生产构建与 PWA | Vite + Workbox | 55 项预缓存，约 10,340.72KiB | `dist/` |

## Risk-specific checks

- Functional: 21 卡内容模型、照片场景、同形缺口、拖拽和点击替代、完成恢复、21 枚印章均正常。
- Interface/contract: 内容 Schema 增加 `scene`、同形形状和物体数据；进度存储版本保持 `v1`。
- Regression: 首屏引导、家长入口、月球/太阳任务、离线、暂停、减少动效和字体继续通过。
- Security: 所有素材本地化，无账号、追踪或外部运行时图片请求。
- Performance: 首屏约 1.69MB，动画采样 60.7fps，PWA 总体积约 10.1MiB。
- Accessibility / UX / AX: 所有互动支持“先点物体再点缺口”，热区不小于 64×64px，减少动效模式可暂停循环动画。
- Data migration / rollback: 无服务端数据；旧进度按当前内容 ID 过滤。可回退到 v0.1.7 提交 `53435e7`。
- ML evaluation / drift: 不适用。

## Known limitations

- 18 种动物背景为本地真实照片，但当前只有袋鼠宝宝使用真实照片蒙版；其他拖动物以同形透明图形呈现，后续可逐张升级为摄影抠图。
- 非洲象完成后切换真实喷水照片；其他物种首版以缺口补齐、成功文案和场景恢复反馈为主，物种专属粒子/流体动画仍可继续增强。
- 物种位置为大致活动范围，不是精确分布边界。
- 尚未完成 iPadOS Safari / Android Chrome 真机、真实儿童观察、辅助技术人工测试和科普专家终审。
- 未线上部署。

## Release decision

- [ ] Ready
- [x] Ready with limitations
- [ ] Blocked
