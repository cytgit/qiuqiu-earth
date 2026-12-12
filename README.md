# 地球转转

面向 4–6 岁儿童和家长的平板地球探索 PWA。转动地球，点开生物、自然与科学、自然历史和天空知识点，收听中文语音并完成一个简单互动。

## 首版能力

- 默认宇宙主入口：太阳—地球—月球三维系统
- 太阳使用 FBM 颗粒 Shader、边缘变暗、Shader 日冕、细薄日珥、周期性耀斑和 HDR Bloom
- 地球使用昼夜 Shader，公转时按太阳方向显示白天、黑夜与晨昏线
- 点击太阳或月球进入对应知识任务，点击地球进入地球主页
- 可旋转、缩放的 3D 地球，以及 WebGL 不可用时的 2D 地图降级
- 4 个主题、12 个本地知识点
- 12 个知识点全部使用“拖动对象到目标”的直接操作，同时支持先点对象再点目标
- 中文语音、同步字幕和音频失败降级
- 沉浸式全屏星空，月球、太阳和太阳系漂浮入口
- 首次 30 秒引导、发现印章、长按家长入口
- 离线预缓存、安装到主屏幕、无账号和无追踪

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

`pnpm test` 运行单元和组件测试；`pnpm test:e2e` 使用 Playwright 启动本地预览并执行真实浏览器、离线、响应式和性能测试。

## 内容维护

- 知识点数据：`src/content/spots.ts`
- 内容 Schema：`src/content/schema.ts`
- 构建时内容与资源校验：`src/content/validate-content.ts`
- 插画：`public/artwork/`
- 中文语音：`public/audio/`
- 生成插画脚本：`scripts/generate_artwork.py`
- 生成语音脚本：`scripts/generate_audio.py`

修改内容后必须保证每条知识点拥有来源、审核状态、插画、语音和完整字幕。`pnpm build` 会阻止缺失资源进入构建。

## 部署

项目是纯静态 PWA。将 `dist/` 部署到支持 HTTPS 的静态托管环境即可。发布时应保留上一稳定版本目录，并确保 Service Worker 缓存版本与构建版本一致。

## 隐私

首版没有账号、广告、埋点或第三方追踪。应用只在本机 `localStorage` 中保存已发现的印章 ID 和首次引导完成状态。

## 文档

- [设计文档](docs/superpowers/specs/2026-12-12-earth-explorer-design.md)
- [实施计划](docs/superpowers/plans/2026-12-12-earth-explorer.md)
- [交付计划](docs/delivery/delivery-plan.md)
- [验收证据](docs/delivery/acceptance-evidence.md)
- [GitHub 代码级参考](docs/delivery/github-code-reference.md)
- [宇宙场景素材说明](docs/delivery/space-assets.md)
- [上海天文馆星空参考](docs/delivery/shanghai-astronomy-reference.md)
- [后续优化项](docs/future-optimizations.md)
