# 地球转转

面向 4–6 岁儿童和家长的平板探索 PWA。从可旋转的太阳—地球—月球系统出发，进入地球生物与天文知识卡，通过“把碎片补回真实场景”完成互动。

## 核心能力

- 默认宇宙主入口：点击太阳、地球或月球进入对应探索内容。
- 太阳使用真实观测纹理、暖白黑体色、临阶昏暗、日冕、日珥和局部耀斑。
- 太阳耀斑使用 6 个随机低纬活动区槽位，每次激活都位于朝向相机的可见半球；整体约每 1.433 秒出现新喷发并可重叠。
- 地球使用昼夜双纹理 Shader，公转时显示白天、黑夜与晨昏线。
- 地球页不设主题分类，18 种标志性动物直接分布在地球坐标上。
- 地球使用深青星空视觉，177 个国家/地区可点击、高亮并语音播报中文国名。
- 保留地球自转知识点；地球页共有 19 个内容入口。
- 21 张知识卡：18 种动物、地球自转、月球、太阳。
- 动物卡使用真实照片背景、同形缺失缺口和拖入物体，完成后场景恢复。
- 18 个动物拖动物均使用本地摄影抠图或真实照片裁切，不依赖运行时外部服务。
- 地球科学图层支持大气、云层、洋流、河流湖泊、风场和城市灯光，并记忆开关状态。
- 宇宙场景中的地球使用真实地表、城市夜光、透明云层与法线，并以 Fresnel Shader 渲染柔和大气边缘；海洋镜面高光已关闭。
- 月球、太阳和地球自转使用 Three.js 场景，支持暂停、缺失、补齐和继续运行。
- 所有任务支持拖动，也支持“先点物体，再点缺口”。
- 已完成卡片默认观察；点击“再玩互动”后才重新进入挑战。
- 21 枚发现印章、本地进度兼容、减少动效和离线 PWA。
- 所有场景、纹理、语音与图标均本地打包，无外部运行时请求。

## 本地运行

```bash
pnpm install
pnpm dev --host 127.0.0.1 --port 4173
```

打开 `http://127.0.0.1:4173`。

## 验证与构建

```bash
pnpm test
pnpm check
pnpm build
pnpm test:e2e
```

`pnpm test` 运行单元和组件测试；`pnpm test:e2e` 使用 Playwright 启动本地预览并执行真实浏览器、离线、响应式、字体和性能测试。

## 内容与场景维护

- 知识点数据：`src/content/spots.ts`
- 内容 Schema：`src/content/schema.ts`
- 场景互动：`src/components/scenes/`
- 天体场景：`src/components/cosmos/SkyOrrery.tsx`
- 动物场景背景：`public/scenes/`
- 透明物体：`public/cutouts/`
- 中文语音：`public/audio/`
- 动物场景下载与裁切：`scripts/fetch_scene_assets.py`
- 语音生成：`scripts/generate_audio.py`

修改内容后必须保证每条知识点拥有来源、审核状态、场景背景、语音和完整字幕。`pnpm build` 会阻止缺失资源进入构建。

## 部署

项目是纯静态 PWA。将 `dist/` 部署到支持 HTTPS 的静态托管环境即可。发布时应保留上一稳定版本目录，并确保 Service Worker 缓存版本与构建版本一致。

## 隐私

应用没有账号、广告、埋点或第三方追踪。应用只在本机 `localStorage` 中保存已发现的印章 ID 和首次引导完成状态。

## 文档

- [场景化互动设计](docs/superpowers/specs/2026-12-13-scene-interaction-redesign.md)
- [实施计划](docs/superpowers/plans/2026-12-13-scene-interaction-redesign.md)
- [动物场景素材](docs/delivery/scene-assets.md)
- [验收证据](docs/delivery/acceptance-evidence.md)
- [发布说明](docs/delivery/release-notes.md)
- [后续优化项](docs/future-optimizations.md)
