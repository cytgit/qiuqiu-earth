# Acceptance Evidence

> UI 截图属于本地验证产物，不纳入 Git。Playwright 新生成的截图写入 `output/playwright/screenshots/`（已在 `.gitignore` 中忽略）；本文中的历史截图名称仅用于说明验证范围。

## Delivery

- Scope: 《地球转转》v0.2.1，21 张场景化知识卡、18 种动物摄影抠图、3D 天体缺失恢复与 21 枚印章。
- Version/commit: `v0.2.1` / `3689157`（抠图增强提交另行记录）。
- Environment: macOS，Node `v24.22.3`，pnpm `10.34.9`，Vite `8.4.2`，Playwright `1.66.0`，Chrome headless。
- Deployment: 用户明确接受暂不线上部署，本次仅本地交付。
- Date: 2026-12-13。

## Evidence

| Requirement                 | Method                | Result                                                                | Artifact                                                 |
| --------------------------- | --------------------- | --------------------------------------------------------------------- | -------------------------------------------------------- |
| 地球页移除旧分类            | 内容测试 + Playwright | 无“只看…”分类按钮，19 个热点直接显示                                  | 测试日志、Earth 截图                                     |
| 18 种动物全部进入内容清单   | Vitest                | 21 张卡片，18 种动物 + 地球自转 + 月球 + 太阳                         | `src/content/spots.test.ts`                              |
| 动物使用真实场景背景        | 资源测试 + 截图       | 18 张本地场景照片存在，资源校验通过                                   | `public/scenes/`、`scene-assets.md`                      |
| 拖动物与目标使用同形缺口    | 组件测试 + 浏览器     | 物体与缺口共享 shape，拖入后缺口消失                                  | `SceneObjectTray.test.tsx`、`PhotoDioramaScene.test.tsx` |
| 18 个拖动物全部使用摄影素材 | 资源测试 + 素材检查   | 每个动物卡都有 `/cutouts/` 摄影物体；14 张透明 WebP、4 张真实照片裁切 | `cutout-assets.md`                                       |
| 完成后拖动物消失            | 组件测试 + 截图       | 托盘显示“已拼好”，不重复显示拖动物                                    | Elephant 完成截图                                        |
| 已完成卡片默认观察          | 组件测试              | 显示“已完成观察”，点击“再玩互动”才重新挑战                            | `KnowledgePanel.test.tsx`                                |
| 月球缺失与恢复              | Playwright            | 月球隐藏、轨道缺口出现；补齐后恢复运行                                | `tests/earth-explorer.spec.ts`                           |
| 太阳缺失与恢复              | 浏览器实测            | 太阳隐藏、地球变暗；补齐后太阳与昼夜恢复                              | Sun 场景截图                                             |
| 地球自转互动                | 浏览器实测            | 轴线缺口和旋转环可补齐，完成后地球恢复自转                            | Earth-rotation 截图                                      |
| 海洋动物场景                | Playwright            | 蓝鲸卡完成缺口互动并获得成功反馈                                      | 新增 E2E                                                 |
| 21 枚印章                   | Vitest + 浏览器       | 印章册 21 格，旧 6 个 ID 不显示                                       | `StampBook.test.tsx`                                     |
| 旧进度兼容                  | Vitest                | 过滤退役 ID，保留仍然存在的 ID 和引导状态                             | `progress.test.ts`                                       |
| 三视口无横向溢出            | Playwright            | 1180×820、1024×768、820×1180 通过                                     | 三视口截图                                               |
| 统一无衬线字体              | Playwright            | 所有可见文字使用统一字体栈                                            | 字体测试                                                 |
| 离线重新打开                | Playwright            | 通过，场景与音频进入 PWA 预缓存                                       | 离线测试                                                 |
| 首屏资源预算                | Performance test      | 1,687,307 bytes                                                       | 测试日志                                                 |
| 动画性能                    | requestAnimationFrame | 60.7fps                                                               | 测试日志                                                 |
| 单元/组件测试               | Vitest                | 34 项通过                                                             | 测试日志                                                 |
| 真实浏览器测试              | Playwright            | 18 项通过                                                             | 测试日志                                                 |
| 生产构建与 PWA              | Vite + Workbox        | 72 项预缓存，约 11,113.04KiB                                          | `dist/`                                                  |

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

- 14 个透明物体使用 macOS Vision 摄影抠图；高草、浮冰、海草和袋鼠宝宝使用真实照片裁切并配合同形轮廓。
- 少数抠图的细碎边缘仍可能包含少量原背景，需要在后续视觉审查中继续修边。
- 非洲象完成后切换真实喷水照片；其他物种首版以缺口补齐、成功文案和场景恢复反馈为主，物种专属粒子/流体动画仍可继续增强。
- 物种位置为大致活动范围，不是精确分布边界。
- 尚未完成 iPadOS Safari / Android Chrome 真机、真实儿童观察、辅助技术人工测试和科普专家终审。
- 未线上部署。

## Release decision

- [ ] Ready
- [x] Ready with limitations
- [ ] Blocked

## Earth country interaction addendum

- Scope: 地球场景统一为深青星空视觉；177 个国家/地区多边形支持点击、选中高亮、中文语音播报与进入入口。
- Environment: macOS，Node `v24.22.3`，pnpm `10.34.9`，Vite `8.4.2`，Playwright `1.66.0`，Chrome headless。
- Design tokens: `#071A20` 背景、`#194B49` 陆地、`#79D7D0` 强调色、`#B7F5E8` 选中描边；控件圆角 8px、卡片圆角 10px。

| Requirement          | Method                           | Result                                                                                                   | Artifact                                     |
| -------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 地球页去除暖色背景   | Playwright computed style + 截图 | 地球壳层背景为 `rgb(7, 26, 32)`                                                                          | `ipad-landscape.png`、`tablet-portrait.png`  |
| 177 个国家均可选择   | Vitest 数据覆盖                  | `countries-110m` 全部中文名称映射齐全，无遗漏                                                            | `countries.test.ts`                          |
| WebGL 国家点击与高亮 | Playwright                       | 真实球体多边形点击后出现选中卡片和抬升高亮                                                               | `earth-country-selected.png`                 |
| 2D 降级与键盘选择    | 组件测试 + Playwright            | 国家路径支持点击、Enter/空格，并同步 `aria-pressed`                                                      | `EarthGlobe.test.tsx`、E2E                   |
| 小国与键盘可达性     | 组件测试 + Playwright            | 原生国家选择器包含全部 177 国，选择后自动聚焦进入按钮                                                    | `EarthGlobe.test.tsx`、E2E                   |
| 地球提亮与实体感     | 真实浏览器截图                   | 海洋、陆地和描边提亮；材质 `opacity=1`、`transparent=false`、`depthWrite=true`，侧面不透明               | `ipad-landscape.png`、`tablet-portrait.png`  |
| 初始视角放大         | Playwright 三视口                | 相机 `altitude` 从 2.15 调至 1.65，地球明显放大；三视口无横向溢出                                        | 三视口截图                                   |
| 背面热点不穿透       | Playwright computed style + 截图 | 背面热点 `visibility:hidden`、`opacity:0`、`aria-hidden=true`、`tabindex=-1`；正面热点可见可点           | `visual.spec.ts`、`earth-backside-fixed.png` |
| 国名语音播报         | Vitest + 浏览器 stub             | `zh-CN` 语音播报；关闭声音时不调用播报                                                                   | `speech.test.ts`                             |
| 进入国家入口保留     | 组件测试 + Playwright            | 选中后显示“进入{国名}”，当前反馈内容准备中                                                               | `EarthGlobe.test.tsx`、E2E                   |
| 竖屏国家卡片边界     | Playwright                       | 820×1180 下卡片与 56px 入口按钮均在视口内且无横向溢出                                                    | `earth-country-selected-portrait.png`        |
| 自动化回归           | Vitest + Playwright              | Vitest 44 项、Playwright 23 项全部通过                                                                   | 测试日志                                     |
| 独立代码审查         | 只读子代理评审                   | 发现 6 项，修复 WebGL 悬停空值、小国可达性、键盘路径、静态地图误导和语音失败反馈；知识卡保留照片内容表现 | 本轮评审记录                                 |
| 性能与生产构建       | Performance + Vite               | 首屏 1,693,076 bytes，动画 60.7fps；PWA 预缓存 72 项，约 11,052.93KiB                                    | `dist/`                                      |

### Remaining limitations

- 当前“进入国家”仅保留入口和内容准备中反馈，尚未实现国家详情内容。
- 极小国家在地球远景下仍可能需要先缩放，或通过国家选择器直接选择。
- Web Speech API 的实际音色取决于设备已安装的中文语音；不支持时不影响文字选择。
- 仓库没有线上部署目标、域名或凭据，本轮未部署，仅完成本地生产构建与浏览器验收。

## Realistic Moon addendum

- Scope: 日地月系统中的月球升级为真实月面纹理、月壤光学、微地形、地球反照与轻微天平动。

| Requirement      | Method                | Result                                                                             | Artifact                                      |
| ---------------- | --------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------- |
| 真实月面纹理     | 资源测试 + 浏览器截图 | 本地真实反照率纹理存在，宇宙月球与拖拽物共用                                       | `assets.test.ts`、`cosmos-moon-realistic.png` |
| 月壤光学与微地形 | 静态契约 + 真实浏览器 | `data-effects` 包含 `moon-real-albedo lommel-seeliger relief earthshine libration` | `visual.spec.ts`、`cosmos-main.png`           |
| 月相与暗面细节   | 多时间截图            | 月海、环形山和明暗终止线可辨，无普通镜面高光                                       | `cosmos-moon-realistic.png`                   |
| 月球任务回归     | Playwright            | 月球缺失、拖入轨道、点击入口和知识卡正常                                           | 全量 E2E                                      |
| 自动化回归       | Vitest + Playwright   | Vitest 53 项、Playwright 27 项全部通过                                             | 测试日志                                      |
| 月潮汐锁定       | 单元测试 + 浏览器契约 | `data-moon-lock=tidal`，月球相对公转无反向补偿，仅保留 1.5°/0.8° 天平动            | `SkyOrrery.test.tsx`、`visual.spec.ts`        |
| 性能与生产构建   | Performance + Vite    | 首屏 2,902,944 bytes，动画 60.7fps；PWA 80 项，约 15,301.48KiB                     | `dist/`                                       |

### Known limitations

- Three.js 示例月面纹理在正式公开商用发布前仍需完成许可复核。
- 系统总览尺度下月球较小，更多环形山细节需要用户放大观察。
- 地球反照与微地形为实时 Shader 近似，不是物理级光传输模拟。

## Cosmic realistic Earth addendum

- Scope: 宇宙主场景地球从固定蓝色大气球壳升级为真实地表、城市夜光、云层、法线与 Fresnel 大气散射，并关闭海洋镜面高光。
- Root cause: 原大气层为半径 `1.1` 的 `BackSide MeshBasicMaterial` 球壳，固定青色、`opacity=0.17`，因此形成粗糙均匀蓝圈。

| Requirement                | Method                     | Result                                                                                             | Artifact                             |
| -------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 移除粗糙蓝色厚圈           | 代码检查 + Playwright 截图 | 固定 BackSide 球壳已删除，改为 FrontSide Fresnel Shader                                            | `cosmos-earth-realistic-closeup.png` |
| 真实地表与夜光             | 资源测试 + 浏览器截图      | 5 张本地地球贴图存在，昼夜与城市灯光生效                                                           | `assets.test.ts`、`cosmos-main.png`  |
| 云层与法线                 | 浏览器截图 + 静态契约      | `data-effects` 包含 `earth-clouds-normal fresnel-atmosphere`                                       | `visual.spec.ts`                     |
| 关闭海洋镜面高光、柔化昼面 | 浏览器截图 + 代码检查      | 白色高光斑消失；法线扰动 0.22，昼面采用平滑包裹光照并提高环境光底值                                | `cosmos-earth-realistic-closeup.png` |
| 北极过曝修复               | 浏览器截图 + Shader 检查   | 昼面高光柔性压缩，极地冰雪加入冷色修正，极区云层衰减 78%                                           | `cosmos-earth-realistic-closeup.png` |
| 太阳随机低纬活动区         | Playwright 真实浏览器      | 6 个槽位随机生成 `±60°` 内且朝向相机的活动区；每 1.433 秒新增喷发、持续 4.2 秒，同时活跃簇不少于 2 | `cosmos-sun-random-low-latitude.png` |
| 点击与天体交互回归         | Playwright 全量回归        | 地球/太阳/月球点击、国家页、离线和引导通过                                                         | 测试日志                             |
| 性能                       | Performance test           | 首屏 2,772,129 bytes；动画 61.3fps                                                                 | 测试日志                             |
| 自动化回归                 | Vitest + Playwright        | Vitest 49 项、Playwright 26 项全部通过                                                             | 测试日志                             |
| 生产构建与 PWA             | Vite + Workbox             | 79 项预缓存，约 13,053.77KiB                                                                       | `dist/`                              |

### Known limitations

- 地球纹理来自 Three.js 官方示例资产，正式公开商用发布前仍需完成第三方资产许可复核。
- 大气层是实时 Shader 近似，不是体积光散射模拟。
- PWA 预缓存总量增至约 13.2MiB，后续可对地球贴图做更适合移动端的压缩版本。

## Home city lights breathing addendum

- Date: 2026-12-15。
- Scope: 家园地球夜面城市灯光从粗粒度亮斑调整为细密暖色灯点，并加入微弱、非同步的呼吸节奏。
- Deployment: 项目规则限定为本地交付，本轮未线上部署。

| Requirement          | Method                           | Result                                                                                                           | Artifact                                   |
| -------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 万家灯火密度         | 数据生成 + Vitest                | 城市灯光增加到 28,000 个真实亮像素点，空间分区细化到 `0.15°`                                                     | `city-lights.json`、`earthVisuals.test.ts` |
| 真实城市位置         | 陆地命中率 + 10 城距离校验       | 灯点陆地命中率 92.93%；北京、上海、东京、伦敦、纽约、巴黎、悉尼、开罗、孟买、圣保罗最近灯点均不超过 14.2km       | `earthVisuals.test.ts`                     |
| 消除规整点阵         | 坐标量化检查 + 浏览器截图        | 坐标保留 `0.001°` 并施加确定性亚像素抖动；固定 `0.05°` 格点仅剩 10/28,000                                        | `earth-city-lights-real-cities.png`        |
| 近景圆斑与可见度修正 | Shader 检查 + 东亚近景浏览器截图 | 城市灯光完全由暖色普通混合点光绘制，不再叠加夜间底图亮斑；点光约 1.5–2.5px，既有清晰可见度，又不会叠加成白色圆斑 | `earth-city-lights-real-cities.png`        |
| 暖色层次与过曝压缩   | Shader 检查 + 浏览器截图         | 使用暗金、暖金、灯芯三级色；Bloom 收敛至 `0.14/0.12/1.0`                                                         | `EarthGlobe.tsx`、`earthVisuals.ts`        |
| 微弱呼吸节奏         | Shader 检查 + 浏览器帧差         | 4.3–7.4 秒非同步正弦呼吸，深度 `1.2%–7.2%`；夜面区域 2.1 秒平均通道变化约 2.3–6.3/255，静态海洋约 0.5/255        | `earthVisuals.ts`、浏览器截图              |
| 减少动态效果         | Playwright                       | `data-city-light-motion=static`，灯光保持不变                                                                    | `earth-layers.spec.ts`                     |
| 性能与回归           | Performance + Playwright         | 首屏 2,771,775 bytes；61.3fps；全量 27 项通过                                                                    | 测试日志                                   |
| 单元与构建           | Vitest + Vite                    | Vitest 52 项通过；生产构建与 PWA 生成通过；预缓存 79 项，约 15,066.29KiB                                         | `dist/`                                    |

### Rollback

恢复 `scripts/extract_city_lights.swift` 的 `0.9°/1,800` 配置并重新生成 `city-lights.json`，同时恢复 `EarthGlobe.tsx` 的原灯光叠加与 Bloom 参数、`earthVisuals.ts` 的原点光 Shader。无接口、存储或服务端数据迁移。

## Earth surface-anchored clouds and flowing rivers addendum

- Date: 2026-12-16.
- Scope: 替换失真云图，移除液体式云层 UV 动画；湖泊恢复青蓝色并降低高度；河流增加流动高光。
- Deployment: 项目规则限定为本地交付，本轮未线上部署。

| Requirement    | Method                     | Result                                                                                   | Artifact                                                   |
| -------------- | -------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 更高分辨率云图 | 素材检查                   | 云图改为 Solar System Scope 2048×1024 JPEG，CC BY 4.0                                    | `earth-clouds-2k.jpg`、`space-assets.md`                   |
| 云层与板块同步 | Shader 契约 + 浏览器截图   | 直接采样球面 `vUv`，无 UV 漂移、双重采样或空间形变；两次自转截图保持同一地表锚定         | `earthVisuals.test.ts`、`earth-surface-cloud-river-flow-*` |
| 云层不再像液体 | Shader 契约                | 只保留 2% 透明度呼吸和极区衰减                                                           | `earthVisuals.test.ts`                                     |
| 河流水流效果   | 单元契约 + 浏览器截图      | 蓝色光晕、0.87 主体宽度、2.03 光晕宽度、0.18/0.12 流动虚线与 8400ms 动画；减少动效时关闭 | `earthVisuals.test.ts`、旋转前后截图                       |
| 湖泊回退与高度 | 代码检查                   | 湖泊恢复青蓝色，路径描边与多边形高度统一为 `0.006`                                       | `EarthGlobe.tsx`                                           |
| 本地与离线     | 构建 + PWA                 | 未新增运行时网络请求；新云图进入 PWA 预缓存                                              | `dist/`                                                    |
| 自动化回归     | Vitest + Playwright + Vite | Vitest 55 项通过；Playwright 25 项通过、3 项 GPU 专用场景跳过；生产构建与 PWA 生成通过   | 测试日志                                                   |
| 性能           | Performance test           | 首屏 2,677,741 bytes；动画 60.7fps；PWA 预缓存 80 项，约 15,648.06KiB                    | 测试日志                                                   |

### Known limitations

- 云图仍是静态本地素材，不是实时卫星云图。
- 等距圆柱投影在南北极仍存在天然拉伸，本轮通过云层极区透明度衰减降低可见度。
- 尚未在真实 iPadOS Safari / Android Chrome 上完成真机视觉验收。

### Rollback

恢复 Three.js `earth_clouds_1024.png`、旧云层 Shader、湖泊高度 `0.012` 和河流静态样式即可。无接口、存储或服务端数据迁移。

## Full GFS wind U/V grid addendum

- Date: 2026-12-16.
- Scope: 保存完整 GFS 10m 风场 U/V 网格，不改变当前流线视觉。
- Deployment: 项目规则限定为本地交付，未线上部署。

| Requirement  | Method                     | Result                                                    | Artifact                                      |
| ------------ | -------------------------- | --------------------------------------------------------- | --------------------------------------------- |
| 完整风场网格 | JSON 契约测试              | `360 × 181`，U/V 各 `65,160` 点，无缺失值                 | `science-layers.json`、`earthScience.test.ts` |
| 精度与方向   | 首点和尺寸校验             | `scale=100`，首点 U=`-476`、V=`75`，对应 `-4.76/0.75 m/s` | `earthScience.test.ts`                        |
| 兼容现有渲染 | 回归测试                   | 154 条风场流线继续保留，当前视觉不变                      | `earthScience.test.ts`、现有 Playwright       |
| 数据体积     | 文件统计                   | `science-layers.json` 约 `735KB`，PWA 预缓存约 `16.6MiB`  | 构建日志                                      |
| 自动化验证   | Vitest + TypeScript + Vite | 风场契约测试、TypeScript、生产构建和 PWA 生成通过         | 测试日志                                      |

### Follow-up

- 第 2 步才切换 GPU 粒子为 U/V 双线性采样；本轮不提前改变风场动画。

## GFS wind particle vector sampling addendum

- Date: 2026-12-16.
- Scope: 风场移动粒子改用完整 GFS 10m U/V 网格，洋流与云层保持不变。
- Deployment: 项目规则限定为本地交付，未线上部署。

| Requirement    | Method                     | Result                                                                | Artifact                |
| -------------- | -------------------------- | --------------------------------------------------------------------- | ----------------------- |
| U/V 双线性采样 | 单元测试                   | 首点、经度接缝和小数点插值正确                                        | `earthScience.test.ts`  |
| 风向与风速驱动 | 单元测试                   | 常量 `10 m/s` U 风向右推进约 `0.971°`/模拟秒，无随机速度              | `earthScience.test.ts`  |
| 粒子系统接入   | Playwright                 | `data-wind-render=vector-grid`，数据日期 `2014-01-31`，网格 `360x181` | `earth-layers.spec.ts`  |
| 视觉回归       | Playwright 截图            | 风场粒子开始/运动两帧截图生成                                         | `earth-wind-gfs-grid-*` |
| 性能           | Playwright rAF             | 风场开启场景 60.7fps                                                  | `performance.spec.ts`   |
| 全量回归       | Vitest + Playwright + Vite | Vitest 61 项、Playwright 27 项通过、3 项 GPU 专用跳过                 | 测试日志                |

### Known limitations

- 使用 2014 GFS 10m 历史样例，不是实时风场。
- 演示加速为 1 秒对应 3 小时。
- 云层尚未接入该风场，也未使用云层高度风。

## Cloud-height GFS wind data addendum

- Date: 2026-12-16.
- Scope: 增加 `850/700/500 hPa` 云层高度风场快照，不改变云图和风场粒子渲染。
- Deployment: 项目规则限定为本地交付，未线上部署。

| Requirement  | Method                     | Result                                                   | Artifact                                    |
| ------------ | -------------------------- | -------------------------------------------------------- | ------------------------------------------- |
| 三层云层风场 | JSON 契约测试              | `850/700/500 hPa`，每层 `36 × 18`、648 点                | `cloud-wind.json`、`earthScience.test.ts`   |
| 气象方向转换 | 首点数值校验               | 850hPa 首点 U=`-1003`、V=`-603`，对应 `-10.03/-6.03 m/s` | `earthScience.test.ts`                      |
| 时间与许可   | 元信息校验                 | 快照 `2026-12-16T09:15`，CC BY 4.0，Open-Meteo 署名      | `cloud-wind.json`、`THIRD_PARTY_NOTICES.md` |
| 资源与体积   | 构建 + 文件统计            | 新增 18,102 bytes；PWA 预缓存 81 项，约 16,602.53KiB     | 构建日志                                    |
| 回归         | Vitest + TypeScript + Vite | Vitest 62 项、TypeScript、生产构建和 PWA 通过            | 测试日志                                    |

### Known limitations

- 10° 教学分辨率，不适合小尺度云运动。
- 静态云图与本快照不是同一来源、同一时刻。
- 本轮没有把该风场应用到云图。

## 700hPa cloud-wind advection addendum

- Date: 2026-12-16.
- Scope: 云图使用 700hPa GFS 风场进行有界流图运动，并完成 Open-Meteo 署名。
- Deployment: 项目规则限定为本地交付，未线上部署。

| Requirement    | Method                     | Result                                              | Artifact                           |
| -------------- | -------------------------- | --------------------------------------------------- | ---------------------------------- |
| 云层高度风纹理 | 单元测试                   | 36×18 RG DataTexture，南北行、首点和通道编码正确    | `earthVisuals.test.ts`             |
| 有界运动       | Shader 契约                | 双相流图，无 `time *` 无界 UV flow                  | `earthVisuals.test.ts`             |
| 场景接入       | Playwright                 | `data-cloud-wind=700hPa`，运动模式 `wind-advection` | `earth-layers.spec.ts`             |
| 合规署名       | Playwright                 | Open-Meteo 署名链接可见且可聚焦                     | `earth-layers.spec.ts`             |
| 视觉回归       | Playwright 截图            | 云层运动前后两帧截图生成                            | `earth-surface-cloud-river-flow-*` |
| 性能           | rAF 测试                   | 云层与风场同时开启 61.3fps                          | `performance.spec.ts`              |
| 全量回归       | Vitest + Playwright + Vite | Vitest 63 项、Playwright 27 项、3 项 GPU 专用跳过   | 测试日志                           |

### Known limitations

- 云图与风场快照不是同一观测时刻。
- 700hPa 是代表性中层云驱动，不是逐云层真实运动。
- 10° 风场适合大尺度云带，不包含小尺度湍流。

## Unified GFS wind and cloud snapshot addendum

- Date: 2026-12-16.
- Scope: 风场粒子与云层运动共用同一份 Open-Meteo GFS 快照，粒子使用 10m，云层使用 700hPa。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement  | Method                   | Result                                                                        | Artifact                                         |
| ------------ | ------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------ |
| 统一时间源   | JSON 契约测试            | 同一快照 `2026-12-16T10:00`，包含 `surface10m + 850/700/500 hPa`              | `gfs-wind-snapshot.json`、`earthScience.test.ts` |
| 网格完整性   | 四层尺寸与首点校验       | 每层 `36 × 18`、648 点；10m 首点 U=`-282`、V=`-699`                           | `earthScience.test.ts`                           |
| 高度层差异   | 元信息与纹理测试         | 粒子读取 `surface10m.grid`；云层读取同一快照 `700hPa` 网格                    | `EarthGlobe.tsx`、`earthVisuals.test.ts`         |
| 场景时间一致 | Playwright               | `data-cloud-wind-date` 与 `data-wind-source-date` 均为 `2026-12-16T10:00`     | `visual.spec.ts`、`earth-layers.spec.ts`         |
| 粒子网格     | Playwright               | `data-wind-render=vector-grid`，`data-wind-grid=36x18`                        | `visual.spec.ts`、`earth-layers.spec.ts`         |
| 云端运动     | Shader + Playwright      | 双相有界流图；`data-cloud-wind=700hPa`，`wind-advection`                      | `earthVisuals.test.ts`、场景验收                 |
| 状态与许可   | UI 检查                  | 明示同快照风场粒子、背景流线来源差异，并保留 Open-Meteo CC BY 4.0 署名链接    | 状态区、`THIRD_PARTY_NOTICES.md`                 |
| 离线可用     | 生产构建 + PWA           | 新快照进入 Service Worker 预缓存；旧 `cloud-wind.json` 不再被请求             | `dist/sw.js`、离线 Playwright                    |
| 性能         | Playwright rAF           | 云层与风场同时开启 `61.3fps`；首屏资源 `2,679,729 bytes`                      | `performance.spec.ts`                            |
| 全量回归     | Prettier + Vitest + Vite | Vitest `63/63`、Playwright `27 passed / 3 skipped`、TypeScript 和生产构建通过 | 测试日志                                         |

### Known limitations

- 云图仍是静态本地素材，只统一风场运动时间，不代表云图与风场同观测时刻。
- `10m` 与 `700hPa` 是不同高度层，分别用于地表风粒子和中层云运动。
- 10° 教学网格适合大尺度环流与云带，不包含小尺度湍流。
- 未线上部署，未推送远端；由用户手动触发推送。

## NASA cloud observation content addendum

- Date: 2026-12-17.
- Scope: 使用 NASA GIBS MODIS Aqua 三日云量合成补齐地球云图内容来源，并保留静态回退。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement    | Method                         | Result                                                                        | Artifact                                 |
| -------------- | ------------------------------ | ----------------------------------------------------------------------------- | ---------------------------------------- |
| 观测数据来源   | GIBS Capabilities + WMS        | `MODIS_Aqua_Cloud_Fraction_Day`，`2km`，`2048×1024` PNG                       | `fetch_nasa_cloud_fraction.py`           |
| 当日完整性判断 | Alpha 覆盖率校验               | `2026-12-17` 仅 `16.62%`，被拒绝；最近完整主日期为 `2026-12-16`               | 元数据 `dailyCoverage`                   |
| 三日缺口合成   | 最新有效像素优先               | `12-16`、`12-15`、`12-14` 合成覆盖率 `99.83%`                                 | `cloud-observation.json`                 |
| 科学色板转换   | 官方 Colormap XML              | 101 个 RGB 色值全部映射到 `0–100%` 云量，未知颜色 `0`                         | `MODIS_Cloud_Fraction.xml`、生成脚本     |
| 本地素材       | PNG + 元数据契约               | 云量 PNG `2048×1024`、`621,783 bytes`；日期范围 `2026-12-14/2026-12-16`       | `earth-clouds-observed-2k.png`           |
| 运行时切换     | Playwright                     | `data-cloud-content=nasa-gibs-modis-aqua`，日期范围与 NASA 署名可见           | `earth-layers.spec.ts`、`visual.spec.ts` |
| 失败回退       | 浏览器 Fetch 故障注入          | 元数据请求失败后 `data-cloud-content=bundled-fallback`，显示“本地备用云图”    | `earth-layers.spec.ts`                   |
| 云量通道       | Shader 契约                    | 云层、云影和城市灯光遮挡统一读取云量 `.r` 通道                                | `earthVisuals.test.ts`                   |
| 视觉校准       | Playwright 截图                | 云量观测纹理保留结构；后续风云统一修正将基础透明度降至 `0.08`                 | `earth-surface-cloud-river-flow-*`       |
| 离线与体积     | 生产构建 + PWA                 | 预缓存 `83` 项，约 `17,223.27KiB`；包含 NASA 云量 PNG 和元数据                | `dist/sw.js`、离线 Playwright            |
| 性能           | Playwright rAF                 | 云层与风场同时开启 `61.3fps`                                                  | `performance.spec.ts`                    |
| 全量回归       | Prettier + Vitest + Playwright | Vitest `65/65`、Playwright `28 passed / 3 skipped`、TypeScript 和生产构建通过 | 测试日志                                 |

### Known limitations

- `MODIS_Aqua_Cloud_Fraction_Day` 表示云覆盖率，不是卫星真彩色照片。
- 三日合成用于补齐单日轨道空隙，不代表同一时刻的全球快照。
- 当前采用手动构建期更新，浏览器运行时不自动刷新 NASA 数据。
- 云量观测与 GFS `700hPa` 风场时间相近，但不声称逐像素同一观测时刻。
- 未线上部署，未推送远端；由用户手动触发推送。

## Cloud-wind alignment and cloud veil correction addendum

- Date: 2026-12-17.
- Scope: 风场粒子与云层统一到同一 700hPa 风场，停止渲染 2014 风场背景流线，并降低云量白色薄幕。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement  | Method                         | Result                                                                                    | Artifact                                              |
| ------------ | ------------------------------ | ----------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 风向对齐根因 | GFS 网格逐点对比               | 原 10m 粒子与 700hPa 云层平均风向差 `54.1°`，仅 `40.9%` 点不超过 `30°`                    | `gfs-wind-snapshot.json` 分析                         |
| 风云同层     | 场景接入                       | 粒子和云层都读取同一快照 `700hPa` 网格                                                    | `EarthGlobe.tsx`、`data-wind-level`                   |
| 流线冲突清理 | 场景检查                       | 2014 风场 `paths` 不再加入地球渲染；洋流和河流不受影响                                    | `EarthGlobe.tsx`                                      |
| 白雾修正     | Shader + 浏览器截图            | 云量映射 `smoothstep(0.60, 0.99)`，基础透明度 `0.08`；地表、云带和粒子均可辨识            | `earthVisuals.ts`、`earth-surface-cloud-river-flow-*` |
| 状态说明     | Playwright                     | 显示“云雾同层 700hPa”和 GFS 快照时间                                                      | `earth-layers.spec.ts`                                |
| 全量回归     | Prettier + Vitest + Playwright | Vitest `65/65`、Playwright `28 passed / 3 skipped`；PWA `83` 项、`17,223.34KiB`，离线通过 | 测试日志                                              |

### Known limitations

- 700hPa 是云层高度风，不代表近地面风。
- 10m、850、500hPa 数据仍保留，但当前地球场景不渲染。
- 云量纹理仍是三日观测合成，不是逐小时卫星云图。

## Cloud top height texture addendum

- Date: 2026-12-18.
- Scope: 用 Cloud Top Height 生成云顶明暗和局部起伏，替代平板式白色 Cloud Fraction 贴图。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement | Method                         | Result                                                                                       | Artifact                                              |
| ----------- | ------------------------------ | -------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 云纹理来源  | GIBS 双产品 + 官方色板         | `MODIS_Aqua_Cloud_Fraction_Day` + `MODIS_Aqua_Cloud_Top_Height_Day`；云顶高度范围 `0–12000m` | `fetch_nasa_cloud_texture.py`                         |
| 覆盖完整性  | Alpha/色板契约                 | 云量覆盖 `99.80%`，云顶高度覆盖 `95.41%`；未知色板颜色为 0                                   | `cloud-observation.json`                              |
| 纹理通道    | PNG 检查                       | `1536×768` RGB：R=Cloud Fraction，G=Cloud Top Height，B=云顶局部起伏；文件 `2,343,786 bytes` | `earth-clouds-topography.png`                         |
| Shader 细节 | Shader 契约 + Playwright 截图  | 云色、透明度和局部明暗由高度与起伏共同决定，不再使用单一白色云量层                           | `earthVisuals.ts`、`earth-surface-cloud-river-flow-*` |
| 风场一致性  | Playwright                     | 风场粒子与云层继续统一 `700hPa`，旧风场背景流线不渲染                                        | `data-wind-level=700hPa`                              |
| 回退        | 浏览器故障注入                 | 元数据或纹理失败时回退 `earth-clouds-2k.jpg`                                                 | `earth-layers.spec.ts`                                |
| 全量回归    | Prettier + Vitest + Playwright | Vitest `65/65`、Playwright `28 passed / 3 skipped`；PWA `83` 项、`18,906.70KiB`，离线通过    | 测试日志                                              |

### Known limitations

- 云顶高度不是卫星真彩色照片，纹理只表达云顶高度与局部起伏。
- 云量与云顶高度均为三日合成，不是同一时刻的全球快照。
- 当前仍为构建期离线快照，不自动刷新 NASA 数据。

## Cloud layer single-sampling and polar stretch addendum

- Date: 2026-12-18.
- Scope: 移除同一云图双相采样重影，低通云顶起伏，并增加极区细节/透明度/位移保护。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement  | Method                         | Result                                                                                    | Artifact                                                |
| ------------ | ------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 云层数量审计 | 代码检查                       | 地球场景只有一个可见云层球壳；云影和城市灯光只是复用同一纹理                              | `EarthGlobe.tsx`                                        |
| 单次采样     | Shader 契约                    | 移除 `phase0/phase1`，只保留 `cloudUv` 单次采样                                           | `earthVisuals.test.ts`                                  |
| 有界风场运动 | Shader 契约                    | 使用 `motionPhase` 正弦位移，位移限制在 `±0.5 × displacement`                             | `earthVisuals.ts`                                       |
| 低通云顶起伏 | 生成脚本 + 元数据              | B 通道使用半径 4 局部对比，元数据版本 3、`reliefFilter=radius-4-local-contrast`           | `fetch_nasa_cloud_texture.py`、`cloud-observation.json` |
| 极区保护     | Shader 契约 + 浏览器截图       | `polarDetail`、`polarOpacity`、`polarMotion` 三层保护；极点不再暴露高频放射条纹           | `earthVisuals.ts`、`earth-surface-cloud-river-flow-*`   |
| 场景属性     | Playwright                     | `data-cloud-sampling=single`、`data-polar-cloud-fade=on`                                  | `earth-layers.spec.ts`、`visual.spec.ts`                |
| 全量回归     | Prettier + Vitest + Playwright | Vitest `65/65`、Playwright `28 passed / 3 skipped`；PWA `83` 项、`18,915.60KiB`，离线通过 | 测试日志                                                |

### Known limitations

- 等距圆柱投影在极点仍有天然收敛，极区云层采用淡出而不是几何重投影。
- 云顶高度纹理仍是三日合成，不是逐小时卫星云图。
- 当前只有一个云层球壳，没有双层或体积云效果。

## Cloud texture seam and streak correction addendum

- Date: 2026-12-18.
- Scope: 移除 B 通道可见起伏，三日合成改为加权融合，并加入空间羽化以消除块状切边和横向拉丝。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement | Method                         | Result                                                                                    | Artifact                                                |
| ----------- | ------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 拼接方式    | 生成脚本 + 元数据              | 三日权重 `1.0/0.75/0.5` 加权；元数据 `compositeMode=weighted-average`                     | `fetch_nasa_cloud_texture.py`、`cloud-observation.json` |
| 纹理去缝    | 生成脚本                       | R/G 通道执行半径 `2` 空间羽化；`seamFeatherRadiusPixels=2`                                | `cloud-observation.json`                                |
| 去除 B 拉丝 | Shader 契约                    | Shader 不再读取 `cloudSample.b`；B 通道为中性值 `128`                                     | `earthVisuals.test.ts`、生成纹理                        |
| 云层采样    | Shader 契约                    | 单次 `cloudUv` 采样；保留 `motionPhase`、极区 detail/opacity/motion 保护                  | `earthVisuals.ts`                                       |
| 场景属性    | Playwright                     | `data-cloud-texture-channels=fraction,height`、`data-cloud-seam-feather=radius-2`         | `earth-layers.spec.ts`、`visual.spec.ts`                |
| 全量回归    | Prettier + Vitest + Playwright | Vitest `65/65`、Playwright `28 passed / 3 skipped`；PWA `83` 项、`18,051.91KiB`，离线通过 | 测试日志                                                |

### Known limitations

- 源数据仍是等距圆柱经纬纹理，极点采用淡出和低通而不是几何重投影。
- 三日加权与空间羽化会牺牲少量局部细节，换取更稳定的整体视觉。
- 当前只有一个云层球壳，没有多层或体积云效果。

## Stable cloud baseline rollback addendum

- Date: 2026-12-18.
- Scope: 将默认地球云层回退到本地 Solar System Scope 自然云图，并将 NASA 派生云纹理隔离为实验。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement | Method                         | Result                                                                                    | Artifact                                          |
| ----------- | ------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 默认云层    | 运行时检查                     | 使用 `earth-clouds-2k.jpg`，只有一个可见云球壳，云层随地球自转                            | `EarthGlobe.tsx`、`earthVisuals.ts`               |
| 云纹理清理  | 资源和构建检查                 | 删除 `cloud-observation.json` 与 `earth-clouds-topography.png` 的默认运行时接入           | `dist/sw.js`                                      |
| 风场保留    | Playwright                     | 风场粒子继续使用 `700hPa`，旧 2014 背景流线隐藏                                           | `data-wind-level=700hPa`                          |
| 实验室隔离  | 路径检查                       | NASA 生成脚本移动到 `scripts/experiments/`，输出到 `experiments/nasa-cloud/`              | `scripts/experiments/fetch_nasa_cloud_texture.py` |
| 视觉回归    | Playwright 截图                | 中纬度、北大西洋和极区不再出现块状切边或横向拉丝                                          | `earth-surface-cloud-river-flow-*`                |
| 性能/离线   | Prettier + Vitest + Playwright | Vitest `62/62`、Playwright `27 passed / 3 skipped`；PWA `81` 项、`16,609.36KiB`，离线通过 | 测试日志                                          |

### Known limitations

- 默认云层不再包含卫星观测日期，不显示 NASA 云量状态。
- 风场粒子和云层仍保留高度差异的视觉语义，但云层不再独立跟随 UV 漂移。
- NASA 实验脚本和文档保留，但默认 PWA 不加载实验资产。

## Static cloud visual wind alignment addendum

- Date: 2026-12-18.
- Scope: 从静态自然云图生成视觉风向场，让粒子方向跟随云带切线；不把该层描述为真实气象风。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement  | Method                         | Result                                                                                    | Artifact                                         |
| ------------ | ------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 视觉风向数据 | 生成脚本 + 契约测试            | `144×72` 网格，U/V 各 10,368 点；平均结构一致性 `0.5013`，切线主导比例 `0.3511`           | `visual-wind-field.json`、`earthScience.test.ts` |
| 静态云层     | Playwright                     | 云层保持 `bundled-static`，随地球自转；不加载 NASA 派生纹理                               | `data-cloud-content=bundled-static`              |
| 风向对齐     | Playwright + 截图              | 粒子使用 `visual-cloud-vector-grid`，方向优先来自云带切线，弱纹理回退 GFS                 | `data-wind-source=cloud-texture-tangent`         |
| 风场属性     | Playwright                     | `data-wind-grid=144x72`、`data-wind-level=visual-cloud-tangent`                           | `earth-layers.spec.ts`、`visual.spec.ts`         |
| 性能/离线    | Prettier + Vitest + Playwright | Vitest `63/63`、Playwright `27 passed / 3 skipped`；PWA `82` 项、`16,697.77KiB`，离线通过 | 测试日志                                         |

### Known limitations

- 这是视觉示意风向，不是从静态云图反演的真实气象观测。
- 静态云图没有时间序列，云带方向存在 180° 歧义，使用 GFS 700hPa 解决正反方向。
- 弱纹理区域回退到 GFS 700hPa，不代表每个像素都与云带一致。

## Simulated Earth day/night cycle addendum

- Date: 2026-12-18.
- Scope: 家园地球场景每 50 秒完成一次模拟昼夜循环，并同步更新所有受光图层。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement | Method                         | Result                                                                                            | Artifact                                 |
| ----------- | ------------------------------ | ------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 模拟时间    | 单元测试                       | `EARTH_DAY_CYCLE_MS=50000`，完整周期回到初始太阳方向                                              | `earthVisuals.test.ts`                   |
| 光照同步    | 代码检查 + Playwright          | 地球、云层、大气低层/高层和城市灯光共用同一 `sunDirection`                                        | `EarthGlobe.tsx`                         |
| 晨昏线移动  | 单元测试 + 浏览器验收          | 太阳方向绕 `+Y` 轴负角旋转，直射经度递减，晨昏线相对地表缓慢向西移动                              | `earthVisuals.test.ts`、固定相机前后截图 |
| 减弱动效    | Playwright                     | `prefers-reduced-motion` 下 `data-day-night-motion=static`，太阳方向固定                          | `earth-layers.spec.ts`                   |
| 全量回归    | Prettier + Vitest + Playwright | Vitest `64/64`、Playwright `27 passed / 3 skipped`；PWA `82` 项、`16,698.24KiB`；风场约 `61.3fps` | 测试日志                                 |

### Known limitations

- 模拟的是视觉昼夜循环，不包含真实日期、时区和太阳赤纬。
- 50 秒是演示速度，不代表真实一天时长。

## Earth water interaction and conditional attribution addendum

- Date: 2026-12-19.
- Scope: 河流湖泊悬停、点击、高亮和语音；水体优先于国家；科学来源文案按启用图层显隐。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement    | Method                         | Result                                                                                   | Artifact                                        |
| -------------- | ------------------------------ | ---------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 来源文案       | Vitest 契约测试                | 洋流、云图、河流湖泊和风场分别只在对应图层开启时显示；风场关闭时不出现 GFS 与 Open-Meteo | `earthScience.test.ts`                          |
| 水体交互       | 组件测试 + Playwright          | 河流湖泊支持键映射、悬停 Tooltip、点击高亮和语音；不新增水体选择卡                       | `EarthGlobe.test.tsx`、`earth-explorer.spec.ts` |
| 国家冲突优先级 | 真实 WebGL                     | 先选择俄罗斯，再点击湖泊，湖泊获得选中高亮且国家选择被清除                               | `earth-explorer.spec.ts`                        |
| 水体高亮       | 场景材料检查                   | 选中湖泊填充 `68f1f8/0.84`、描边 `dffbff`；湖泊填充与轮廓均保持 `0.006` 高度             | `earth-explorer.spec.ts`                        |
| 空白球面清除   | 真实 WebGL                     | 点击无对象球面后国家高亮清除；再次点击同一水体可取消水体高亮                             | `earth-explorer.spec.ts`                        |
| 响应式与无障碍 | Playwright                     | 竖屏无横向溢出；2D 回退地图支持键盘；语音失败使用 `aria-live` 提示                       | `visual.spec.ts`、`EarthGlobe.tsx`              |
| 全量回归       | Prettier + Vitest + Playwright | Vitest `66/66`、Playwright `32 passed`；PWA `82` 项、`16,701.91KiB`；性能约 `60.7fps`    | 测试日志                                        |

### Known limitations

- 部分极小湖泊在远景下仍可能被 HTML 热点遮挡，可先缩放后直接点击。
- Natural Earth 1:110m 水体适合全球尺度观察，不用于精细定位。
- 风场仍是视觉示意，不代表实时气象观测。
- 仅本地提交，尚未推送远端。

## River path snap usability addendum

- Date: 2026-12-23.
- Scope: 扩大河流路径不可见拾取走廊，降低细线点击难度，不改变视觉宽度。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement | Method                         | Result                                                                                     | Artifact                            |
| ----------- | ------------------------------ | ------------------------------------------------------------------------------------------ | ----------------------------------- |
| 河流 snap   | Three Raycaster 契约           | `EARTH_WATER_PATH_HOVER_PRECISION=4`；距线段 `3.5` 世界单位命中，旧阈值 `0.35` 不命中      | `earthVisuals.test.ts`              |
| 视觉不变    | 代码检查                       | 只调整 `lineHoverPrecision`，路径 stroke、颜色、动画和水体高度不变                         | `EarthGlobe.tsx`、`earthVisuals.ts` |
| 场景属性    | Playwright                     | 水体交互场景输出 `data-water-snap=4`                                                       | `earth-explorer.spec.ts`            |
| 全量回归    | Prettier + Vitest + Playwright | Vitest `67/67`、Playwright `32 passed`；PWA `82` 项、`16,702.06KiB`；性能约 `60.7/61.3fps` | 测试日志                            |

### Known limitations

- 极端远景下河流仍可能过小，可先缩放后直接点击。
- 扩大 snap 后，靠近河流的国家区域会优先命中河流，这是预期交互行为。

## Water hover rotation pause addendum

- Date: 2026-12-23.
- Scope: 水体悬停期间暂停地球自动旋转，离开后恢复，解决旋转时目标移动导致点击困难。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement | Method                         | Result                                                                                     | Artifact                 |
| ----------- | ------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------ |
| 自转判定    | Vitest 单元测试                | `shouldAutoRotateEarth()` 覆盖正常、悬停水体、选中水体、选中国家和减弱动效                 | `EarthGlobe.test.tsx`    |
| 悬停暂停    | 真实 WebGL                     | 湖泊进入悬停状态时 `data-water-hover-rotation=paused`                                      | `earth-explorer.spec.ts` |
| 离开恢复    | 真实 WebGL                     | 鼠标移出水体后 `data-water-hover-rotation=running`；选中水体期间整体自转仍为 `paused`      | `earth-explorer.spec.ts` |
| snap 保持   | 合约检查                       | `EARTH_WATER_PATH_HOVER_PRECISION=4`，本次不调整 snap                                      | `earthVisuals.ts`        |
| 全量回归    | Prettier + Vitest + Playwright | Vitest `68/68`、Playwright `32 passed`；PWA `82` 项、`16,702.32KiB`；性能约 `60.7/61.3fps` | 测试日志                 |

### Known limitations

- 自转暂停只由水体悬停触发，普通国家悬停仍保持自转。
- 离开水体会立即恢复自转，不会保留额外停顿时间。

## All water path snap six addendum

- Date: 2026-12-23.
- Scope: 河流与湖泊轮廓路径的 snap 统一从 `4` 调整为 `6`。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement | Method                         | Result                                                                                     | Artifact                 |
| ----------- | ------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------ |
| snap 调整   | 常量检查                       | `EARTH_WATER_PATH_HOVER_PRECISION=6`                                                       | `earthVisuals.ts`        |
| 边界契约    | Three Raycaster                | 距线段 `5.5` 世界单位仍命中；旧阈值 `0.35` 不命中                                          | `earthVisuals.test.ts`   |
| 场景属性    | Playwright                     | `data-water-snap=6`                                                                        | `earth-explorer.spec.ts` |
| 视觉不变    | 代码检查                       | 路径 stroke、颜色、流动动画和水体高度不变                                                  | `EarthGlobe.tsx`         |
| 全量回归    | Prettier + Vitest + Playwright | Vitest `68/68`、Playwright `32 passed`；PWA `82` 项、`16,702.32KiB`；性能约 `60.7/61.3fps` | 测试日志                 |

### Known limitations

- snap 增大后，河流或湖泊轮廓附近的国家区域会更优先命中水体。
- 所有水体路径共用同一个 Three.js 射线阈值。

## River width hierarchy addendum

- Date: 2026-12-23.
- Scope: 将河流默认宽度提升到原悬停宽度，并进一步加粗新悬停与选中状态。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement | Method                         | Result                                                                                | Artifact                                   |
| ----------- | ------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------ |
| 默认主体    | 单元契约                       | `EARTH_RIVER_STROKE=0.87`，等于调整前悬停主体宽度                                     | `earthVisuals.test.ts`                     |
| 默认光晕    | 单元契约                       | `EARTH_RIVER_GLOW_STROKE=2.03`，等于调整前悬停光晕宽度                                | `earthVisuals.test.ts`                     |
| 悬停层级    | 单元契约                       | 主体 `1.305`、光晕 `3.045`                                                            | `earthVisuals.test.ts`                     |
| 选中层级    | 单元契约                       | 主体 `1.653`、光晕 `3.857`                                                            | `earthVisuals.test.ts`                     |
| 场景属性    | Playwright                     | `data-river-width=0.87`、`data-river-glow-width=2.03`                                 | `earth-layers.spec.ts`                     |
| 视觉回归    | 浏览器截图                     | 河流主体和光晕更清晰，湖泊及其他图层不变                                              | `earth-surface-cloud-river-flow-start.png` |
| 全量回归    | Prettier + Vitest + Playwright | Vitest `68/68`、Playwright `32 passed`；PWA `82` 项、`16,702.46KiB`；性能约 `60.7fps` | 测试日志                                   |

### Known limitations

- 河流宽度增加后，远景观感比原版本更突出。
- 悬停和选中继续沿用统一倍率，不单独为不同河流设置宽度。

## Curated thirty rivers addendum

- Date: 2026-12-23.
- Scope: 从 Natural Earth 1:50m 中挑选30条代表性河流，补齐黄河，保留 Lake Centerline，修复上下游别名缺段和同名异河冲突，暂不连接 MultiLineString。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement  | Method                         | Result                                                                                         | Artifact                                         |
| ------------ | ------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 数据源       | 生成脚本                       | 使用50m河流源并保留 `River + Lake Centerline`；湖泊仍为110m                                    | `prepare_earth_layers.py`                        |
| 河流范围     | 数据契约                       | 30个唯一名称、228条线段、7,647个坐标点，包含黄河                                               | `earthScience.test.ts`、`science-layers.json`    |
| 别名合并     | 生成脚本                       | `Yellow + Huang → 黄河`、`Amur → 黑龙江`，重复线段去重                                         | `prepare_earth_layers.py`                        |
| 水体选择     | Vitest + WebGL                 | 30个唯一河流名称契约通过，河流可在球面直接选择和高亮                                           | `earthScience.test.ts`、`earth-explorer.spec.ts` |
| 数据元信息   | JSON 契约                      | `version=3`、`featureClasses=[Lake Centerline, River]`、`selection=curated-30`                 | `science-layers.json`                            |
| 完整性与冲突 | 数据契约                       | 尼罗河覆盖 `-3.4°–31.5°`；长江、叶尼塞河、莱茵河补齐上游；科罗拉多河、内格罗河排除异地同名河段 | `earthScience.test.ts`                           |
| 视觉回归     | Playwright 截图                | 水库/湖泊中心线已保留，当前视角仍清晰；MultiLineString 暂未连接                                | `earth-surface-cloud-river-flow-start.png`       |
| 全量回归     | Prettier + Vitest + Playwright | Vitest `70/70`、Playwright `32 passed`；PWA `82` 项、`16,855.63KiB`；性能约 `60.7/61.3fps`     | 测试日志                                         |

### Known limitations

- 30条之外的河流仍不会显示。
- 50m分段保持独立路径，当前不连接 MultiLineString，避免跨越水库或地形的错误连线。
- 中文名称来自项目映射，不使用 Natural Earth 自动音译。

## Line2 river picking threshold patch addendum

- Date: 2026-12-23.
- Scope: 修复粗河流使用 `Line2` 时 `lineHoverPrecision` 未作用的问题。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement  | Method                         | Result                                                                                           | Artifact                                                  |
| ------------ | ------------------------------ | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| 根因确认     | 依赖源码检查                   | `three-render-objects` 只设置 `params.Line.threshold`；`Line2` 读取独立 `params.Line2.threshold` | `three-render-objects.mjs`                                |
| 依赖补丁     | pnpm patch                     | 将 `lineHoverPrecision` 同时应用到 `raycaster.params.Line2.threshold`                            | `patches/three-render-objects@1.46.0.patch`               |
| 补丁复现     | frozen lockfile                | `pnpm install --frozen-lockfile --offline` 通过                                                  | `package.json`、`pnpm-lock.yaml`                          |
| Line2 契约   | Vitest                         | 3px偏移在阈值6时命中，0.35阈值不命中                                                             | `earthVisuals.test.ts`、`threeRenderObjectsPatch.test.ts` |
| 国家冲突场景 | 真实 WebGL                     | 中国已选中时，鼠标在黄河旁3px仍命中黄河；点击后国家选择清空                                      | `earth-explorer.spec.ts`                                  |
| 全量回归     | Prettier + Vitest + Playwright | Vitest `72/72`、Playwright `33 passed`；PWA `82` 项、`16,855.67KiB`；性能约 `60.7/61.3fps`       | 测试日志                                                  |

### Known limitations

- 补丁绑定 `three-render-objects@1.46.0`，升级依赖时必须重新核对或移除补丁。
- `Line2.threshold` 以屏幕像素附加到线宽，与普通 `Line.threshold` 的世界单位语义不同。

## Country and water picker removal addendum

- Date: 2026-12-23.
- Scope: 移除地球右上角“选择国家 / 水体”下拉框及对应冗余逻辑和样式。
- Deployment: 项目规则限定为本地交付，未线上部署，未推送远端。

| Requirement | Method                         | Result                                                                                     | Artifact                                   |
| ----------- | ------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------ |
| 下拉框移除  | 组件测试                       | 正常 WebGL 和回退模式均不再渲染国家/水体选择框                                             | `EarthGlobe.test.tsx`                      |
| DOM 清理    | 代码检查                       | 删除水体下拉选项生成、国家排序和 `.country-picker` 样式                                    | `EarthGlobe.tsx`、`global.css`             |
| 球面交互    | WebGL 回归                     | 国家、湖泊、粗河流仍可直接点击、高亮和语音                                                 | `earth-explorer.spec.ts`                   |
| 回退键盘    | Playwright                     | WebGL 不可用时，2D 世界地图国家仍支持 Enter/Space                                          | `earth-explorer.spec.ts`                   |
| 视觉回归    | 浏览器截图                     | 右上角选择框已消失，页面无横向溢出                                                         | `earth-surface-cloud-river-flow-start.png` |
| 全量回归    | Prettier + Vitest + Playwright | Vitest `72/72`、Playwright `33 passed`；PWA `82` 项、`16,853.95KiB`；性能约 `60.7/61.3fps` | 测试日志                                   |

### Known limitations

- WebGL 模式下水体不再提供键盘下拉入口。
- 极小水体需要先缩放，再直接点击。
