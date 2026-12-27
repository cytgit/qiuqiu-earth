# 风场流动平滑与旧洋流数据清理方案

- 日期：2026-12-27
- 范围：家园地球的风场拖尾动画、旧洋流教学数据与其交互残留
- 状态：已执行，待最终验收

## 目标

- 消除风场拖尾约每 `0.95s` 一次的整段跳变，让粒子头、拖尾和方向感连续。
- 保持当前风场密度、拖尾长度、速度分级和数据来源不变。
- 删除 `science-layers.json` 中 2014 年旧洋流教学路径及其运行时回退、交互和生成逻辑。
- 保留 GLORYS12V1 真实表层洋流流场和图层开关。

## 非目标

- 不接入实时风场或实时洋流。
- 不提高 GFS 风场分辨率。
- 不新增风场箭头、粒子控制面板或新的洋流交互。
- 不改变大气、云层、河流、湖泊和城市灯光。

## 根因

当前 `FlowFieldParticleSystem` 的粒子头每帧推进，但 `trails` 的历史点只在
`trailSampleSeconds` 到期时整体平移一次。风场配置为 `0.95s`，所以主体流线
以约 1Hz 的离散跳变更新；静态截图和平均 FPS 无法发现这个问题。

## 平滑方案

- 为每颗粒子维护 `previousHistories` 与 `histories` 两组拖尾节点。
- 在每个动画帧按采样周期进度对两组节点做位置插值，持续写入 `trailPositions`。
- 采样边界交换历史缓冲并追加最新粒子位置，使边界前后位置连续。
- 拖尾亮头与粒子点使用同一插值位置，避免头部和轨迹分离。
- 经度跨越 `±180°` 时按最短经度差插值。
- 每个动画帧只更新拖尾位置；颜色和透明度仍在采样边界更新，限制 CPU/GPU 成本。
- `prefers-reduced-motion` 下不推进插值，保持静态。

## 旧洋流数据清理

- 从 `public/earth/science-layers.json` 删除 `currents` 节点和 12 条旧路径。
- 从 `EarthScienceData`、`EarthPathDatum` 和路径颜色/动画逻辑中删除旧 `currents` 类型。
- 删除 `createFlowParticleSystem`、`updateFlowParticleSystem` 及相关旧流线粒子回退。
- 删除旧洋流路径的点击、悬停、语音和指针事件过滤逻辑。
- `ocean-currents.json` 改为必需资源；加载失败显示科学图层错误，不再回退到旧教学数据。
- 从 `scripts/prepare_earth_layers.py` 删除 OSCAR 旧洋流下载、转换和写入逻辑。

## 涉及文件

- `src/components/globe/earthVisuals.ts`
- `src/components/globe/earthScience.ts`
- `src/components/globe/EarthGlobe.tsx`
- `src/components/globe/earthVisuals.test.ts`
- `src/components/globe/earthScience.test.ts`
- `src/components/globe/EarthGlobe.test.tsx`
- `tests/earth-layers.spec.ts`
- `tests/visual.spec.ts`
- `tests/performance.spec.ts`
- `public/earth/science-layers.json`
- `scripts/prepare_earth_layers.py`
- `docs/delivery/wind-animation-smoothness-acceptance.md`

## 风险与回滚

- 风险一：每帧插值增加 CPU 和缓冲上传。若风场或风场+洋流低于 30fps，回退到降低动态粒子数量，不牺牲插值连续性。
- 风险二：边界插值导致经度跨越日界线时拉丝。使用最短经度差并对边界增加单测。
- 风险三：删除旧洋流后历史回退消失。真实 `ocean-currents.json` 是构建内必需资源，加载失败必须显式报错，不允许假数据回退。
- 回滚目标：提交 `7f6e325`。

## 验收矩阵

| 项目       | 验收标准                                                                |
| ---------- | ----------------------------------------------------------------------- |
| 帧间连续性 | 采样周期内每次更新都产生小幅轨迹变化；边界前后无突然大位移              |
| 风场视觉   | 仍保持连续短拖尾、方向和速度层级，不变成孤立点                          |
| 经度接缝   | 跨 `±180°` 的拖尾不发生反向长距离拉丝                                   |
| 旧数据清理 | `science-layers.json` 不再包含 `currents`，运行时无旧洋流路径交互或回退 |
| 真实洋流   | GLORYS12V1 0.5° 流场、暖寒颜色、署名和图层开关继续正常                  |
| 减少动效   | 风场与洋流不推进，保留静态画面                                          |
| 性能       | 风场及风场+洋流均不低于 30fps，目标约 60fps                             |
| 工程门禁   | format、TypeScript、Vitest、Playwright、生产构建通过                    |
