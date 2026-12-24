# HydroRIVERS 与 HydroLAKES 数据迁移方案

- 日期：2026-12-24
- 状态：已执行，本地验收通过，待用户验收
- 范围：只替换家园地球河流和湖泊几何数据，不混入本轮视觉样式调整

## 目标

- 将现有 Natural Earth 1:50m 河流和 1:110m 湖泊替换为 HydroRIVERS 与 HydroLAKES 派生数据。
- 保留当前 30 个河名、24 个湖名、点击、悬停、语音、snap、图层开关和统一线宽。
- 所有可动画河流必须从上游指向上游汇入的下游，不能让虚线沿错误方向流动。
- 最终只把裁剪、合并、简化后的少量数据打入 PWA，不接入全球原始大文件。

## 明确不做

- 不做主干河更粗、支流更细的宽度分级。
- 不在运行时请求 HydroSHEDS 服务或下载全球数据。
- 不改变当前河流湖泊配色、glow、动效速度或交互。
- 不为湖泊臆造流向；湖泊只替换面轮廓与属性。

## 数据与许可

- 河流源：HydroRIVERS / RiverATLAS，来自 HydroSHEDS。
- 湖泊源：HydroLAKES，来自 HydroSHEDS。
- HydroSHEDS 公开说明允许研究和商业使用，但必须保留署名与来源链接；正式接入前复核官方许可文本并更新页面 attribution。
- 原始全球数据只进入本机处理缓存，不进入 Git；仓库只保留派生后的简化 GeoJSON 和可复现处理脚本。

## 河流流向处理

这是本次迁移的硬性验收项：

1. 不信任源 Shapefile 中 LineString 的顶点顺序。
2. 使用 HydroRIVERS 的 `NEXT_DOWN`、`DIST_DN_KM`、`DIST_UP_KM` 等拓扑属性建立有向河段图。
3. 以 `NEXT_DOWN` 连接关系校验上下游，必要时反转每个 LineString 的坐标数组。
4. 合并同一河名的连续河段时，按上游到下游重新排序，禁止按 FID 或坐标文件顺序简单拼接。
5. 每条输出河流写入 `flowDirection: "downstream"`，并记录源河段 ID、源拓扑终点和校验状态。
6. 对尼罗河、亚马逊河、长江等代表性河流做方向断言，例如终点必须比起点更接近出海口。
7. 河流渲染动画继续沿 `points` 顺序流动；因此方向校验失败时不得生成正式数据。

## 离线处理管线

### 输入

- HydroRIVERS v10 全球河网及属性。
- HydroLAKES v10 全球湖泊与水库面。
- 现有 `public/earth/science-layers.json` 中的 30 个河名与 24 个湖名作为显示白名单。

### 处理步骤

1. 下载并解压原始数据到项目外缓存目录，记录版本、下载日期和文件校验值。
2. 按当前 30 个河名的位置走廊、流域和人工关键点建立目标河段选择表，避免邻河误入。
3. 使用有向河段图合并连续河段，按流向反转/排序，并保留河流长度、平均流量、Strahler 等级作为可选元数据。
4. 使用 HydroLAKES 挑选 24 个现有湖泊，合并 MultiPolygon，选择最大外环，简化为与当前球面尺度匹配的闭合多边形。
5. 使用固定容差简化并统一到 `[lat,lng,altitude]`，河流海拔 `0.008`，湖泊海拔 `0.006`。
6. 输出迁移报告：源版本、许可、每个河湖的源 ID、点数、路径数、方向校验结果、简化误差和最终文件大小。

### 工具

- 首选一次性 Python 3 虚拟环境：`pyshp`、`shapely`、`pyproj`。
- 原始数据不进入项目依赖或运行时包。
- 处理脚本与白名单放入 `scripts/hydrography/`，只依赖固定版本并提交锁定的依赖清单。
- 若工具安装或大文件处理失败，保留原 Natural Earth 数据，不进入半迁移状态。

## 运行时数据契约

- 继续使用 `EarthPathDatum.points`，避免改动 EarthGlobe 交互主链。
- 可选新增字段：
  - `flowDirection: 'downstream'`
  - `source: 'hydrorivers' | 'hydrolakes'`
  - `sourceIds: string[]`
  - `lengthKm?: number`
  - `averageDischargeCms?: number`
- 河湖名称、ID 规则和 `river:名称` / `lake:名称` 选择键保持不变。
- `science-layers.json` 更新 source 字段，页面 activation 更新为 HydroSHEDS 署名链接。

## 写集合

- `scripts/hydrography/prepare-hydrography.py`
- `scripts/hydrography/selection.json`
- `scripts/hydrography/requirements.txt`
- `public/earth/science-layers.json`
- `src/components/globe/earthScience.ts`
- `src/components/globe/earthScience.test.ts`
- `src/content/assets.test.ts`
- `docs/delivery/hydrorivers-hydrolakes-migration-acceptance.md`

不修改 `EarthGlobe.tsx` 的点击、悬停和语音逻辑，除非类型检查证明新增元数据需要最小兼容调整。

## 依赖与并行边界

- 执行角色：单 Agent 顺序执行，避免两个处理流程同时写 `science-layers.json`。
- 下载/解压与现有代码分析可以并行，但数据选择、流向合并和输出文件只能单写者。
- 每个阶段最多重试 2 次；连续失败时停止并保留原数据。

## 验收矩阵

| 项目     | 验收条件                                                      |
| -------- | ------------------------------------------------------------- |
| 河名覆盖 | 30 个现有名称全部存在，无空名称                               |
| 湖名覆盖 | 24 个现有湖泊全部存在且为闭合多边形                           |
| 流向     | 所有输出河流标记 downstream，拓扑无环，代表性河流方向断言通过 |
| 几何     | 坐标范围合法，线至少 2 点，面无自交或空环                     |
| 交互     | 河流/湖泊点击、悬停、语音、snap、关闭高亮全部通过             |
| 视觉     | 单独图层、昼面、晨昏、夜面截图通过，无诡异断裂或错误逆行      |
| 体积     | `science-layers.json` 目标不超过约 3MB，首屏资源预算继续通过  |
| 性能     | 动画保持约 60fps，无明显加载退化                              |
| 许可     | 页面显示 HydroSHEDS / HydroRIVERS / HydroLAKES 与许可链接     |

## 回滚

- 数据文件回滚到提交 `e215e1a` 对应的 Natural Earth 版本。
- 删除离线处理脚本和可选中字段不影响运行时旧数据。
- 无数据库迁移、无用户进度格式变化。

## 执行顺序

1. 固化下载源、版本、许可和校验值。
2. 建立 30 河/24 湖选择表并试处理。
3. 完成流向校验并生成派生 JSON。
4. 接入类型、署名与数据测试。
5. 浏览器视觉、交互、体积和性能验收。
6. 更新验收文档并仅本地提交，不推送。
