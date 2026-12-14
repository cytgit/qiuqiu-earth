# 地球科学图层验收记录

- 验收日期：2026-12-13
- 范围：大气层、云层、洋流、河流与湖泊、风场、城市灯光六个开关
- 部署：用户明确接受暂不线上部署

## 自动验证

| 项目 | 结果 |
|---|---|
| TypeScript | `pnpm check` 通过 |
| 单元与组件测试 | Vitest 49 项通过 |
| 真实浏览器回归 | Playwright 26 项通过 |
| 生产构建 | `pnpm build` 通过 |
| 首屏传输 | 2,771,247 bytes |
| 动画采样 | 60.7fps |
| PWA | 79 项预缓存，约 13,049.99KiB |
| 三视口 | iPad 横屏、4:3、竖屏无横向溢出 |
| 国家点击 | WebGL 国家选择回归通过 |
| 离线 | PWA 离线重新打开通过 |

## 视觉验证

- 桌面：默认图层为大气、云层、洋流、城市灯光，其余关闭。
- 全图层：河流、湖泊和风场流线可见，未遮挡动物热点。
- 城市灯光：夜面显示暖白城市光点，昼面不显示。
- 竖屏：图层控制带横向滚动，页面无横向溢出。
- 减少动效：云层停止旋转，洋流和风场关闭持续位移动画。
- 截图：
  - `docs/delivery/screenshots/earth-v2-atmosphere.png`
  - `docs/delivery/screenshots/earth-v2-clouds.png`
  - `docs/delivery/screenshots/earth-v2-currents.png`
  - `docs/delivery/screenshots/earth-v2-rivers.png`
  - `docs/delivery/screenshots/earth-v2-wind.png`
  - `docs/delivery/screenshots/earth-v2-city.png`
  - `docs/delivery/screenshots/earth-v2-default.png`
  - `docs/delivery/screenshots/earth-v2-all.png`
  - `docs/delivery/screenshots/earth-v2-portrait.png`
  - `docs/delivery/screenshots/earth-day-night-on.png`
  - `docs/delivery/screenshots/earth-day-night-off.png`

## 数据说明

- 洋流与风场是 `2014-01-31` 的离线教学样例，不是实时数据。
- 河流与湖泊来自 Natural Earth 1:110m，适合全球尺度观察，不用于精细地理定位。
- 城市灯光读取现有本地夜间纹理，仅作为人类活动教学图层。

## 已知限制

- 大气层使用双层散射 Shader，不是完整体积光路积分。
- 云层使用双层动态云壳和云影，不是高成本体积云 Raymarching。
- 洋流和风场使用本地教学流线及动画粒子，不包含完整实时矢量场。
- 实时卫星、实时洋流和实时天气仍属于后续优化项。
