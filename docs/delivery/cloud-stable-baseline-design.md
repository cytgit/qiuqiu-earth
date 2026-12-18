# 云层稳定视觉基线回退设计

- 状态：已实现
- 日期：2026-12-18
- 范围：将默认地球云层恢复到 Solar System Scope 静态自然云图
- 非范围：重新接入 NASA 派生云纹理、实时云图、体积云

## 决策

NASA `Cloud Fraction + Cloud Top Height` 派生纹理能够表达科学覆盖，但在这套低龄地球视觉中持续产生：

- 块状切边
- 日期拼接边界
- 横向拉丝
- 极区投影放射
- 云层与地表层次冲突

继续叠加透明度和局部修补会不断提高复杂度，但整体视觉仍不稳定。因此默认运行时回退到已知稳定的自然云图，NASA 方案只保留为未启用实验。

## 稳定基线

- 云图：`public/textures/earth-clouds-2k.jpg`
- 来源：Solar System Scope Earth clouds
- 许可证：CC BY 4.0
- 尺寸：`2048 × 1024`
- 可见云层：1 个球壳
- 云层固定在地球表面，随地球自转
- 不进行独立 UV 位移
- 不再使用 Cloud Fraction / Cloud Top Height 通道

风场保持上一阶段的改进：

- 风场粒子方向使用静态云图视觉风向场 `visual-wind-field.json`
- GFS `700hPa` 用于速度、方向符号和弱纹理回退
- 旧 2014 风场背景流线不渲染
- 洋流、河流、湖泊和城市灯光不受影响

## 实验资产处理

- NASA 生成脚本移动到 `scripts/experiments/fetch_nasa_cloud_texture.py`
- 实验输出目录为 `experiments/nasa-cloud/`
- `public/earth/cloud-observation.json` 删除
- `public/textures/earth-clouds-topography.png` 删除
- 默认 PWA 不再预缓存 NASA 实验纹理
- 历史设计和验收记录保留在 `docs/delivery/`

## 运行时变更

- `EarthGlobe.tsx` 直接使用 `globeTextures.clouds`
- 移除 NASA 元数据加载和纹理替换
- `createCloudMaterial` 恢复为单次静态纹理气体效果
- 场景属性：
  - `data-cloud-content="bundled-static"`
  - `data-cloud-motion="globe-rotation"`
- 状态区显示“云层使用本地自然云图 · 随地球自转”
- Open-Meteo 署名继续用于 GFS 风场数据

## 风险与回退

| 风险                 | 影响                         | 缓解                                |
| -------------------- | ---------------------------- | ----------------------------------- |
| 云层不再独立随风移动 | 风场与云层运动无直接视觉绑定 | 云层随地球自转，风场作为独立示意层  |
| 失去观测日期         | 不显示近实时云量             | 状态明确为本地自然云图，不暗示实时  |
| 未来重新接入实验云图 | 可能与主视觉冲突             | 实验脚本和输出隔离在 `experiments/` |

回退方式：从 Git 历史恢复 NASA 实验纹理接入；默认包不需要任何 NASA 数据即可运行。

## 验收标准

- 默认场景只有一个自然云层
- 中纬度、北大西洋和极区不再出现切块或拉丝
- 云层随地球自转
- 700hPa 风场粒子和旧流线策略保持
- PWA 不再包含实验云图
- Vitest、Playwright、TypeScript、Prettier、构建和离线通过
- 仅本地提交，禁推远端
