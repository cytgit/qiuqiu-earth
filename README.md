# 地球转转

面向 4–6 岁儿童和家长的平板探索 PWA。从可旋转的太阳—地球—月球系统出发，进入地球生物与天文知识卡，通过“把碎片补回真实场景”完成互动。

项目当前处于本地交付阶段，默认不对外部署。

## 核心能力

- 默认宇宙主入口：点击太阳、地球或月球进入对应探索内容。
- 真实太阳纹理、临边昏暗、日冕、日珥，以及 6 个错峰活动的低纬耀斑区域。
- 真实地球昼夜纹理、Rayleigh/Mie 体积散射大气、云层、地形法线和 28,000 个真实位置城市灯点。
- 月球使用真实月面反照率、Lommel-Seeliger 月壤光学、纹理梯度微地形、地球反照和轻微天平动。
- 177 个国家/地区可点击、高亮、中文语音播报，并保留国家内容入口。
- 21 张知识卡：18 种动物、地球自转、月球和太阳。
- 动物卡使用本地摄影场景、同形缺失缺口和拖入互动，完成后恢复场景。
- 大气、云层、真实 GLORYS12V1 表层洋流、河流湖泊、GFS 10m 风场和城市灯光科学图层。
- 21 枚发现印章、本地进度、减少动效和离线 PWA。
- 所有运行时素材本地打包，不依赖外部图片、音频或 API 服务。

## 环境要求

- Node.js `24.22.3`，见 `.nvmrc`
- pnpm `10.34.9`
- Chrome，用于本地 Playwright 测试

```bash
corepack enable
pnpm install --frozen-lockfile
```

## 本地开发

```bash
pnpm dev
```

固定访问地址：<http://127.0.0.1:4176/>

常规预览与 Playwright 使用不同端口。Playwright 专用端口为 `4173`，不得替代常规预览端口。

## 检查与测试

```bash
pnpm format:check
pnpm check
pnpm test
pnpm build
pnpm test:e2e
```

- `pnpm check`：TypeScript 静态检查。
- `pnpm test`：Vitest 单元与组件测试。
- `pnpm build`：内容/资源校验、TypeScript 检查和生产构建。
- `pnpm test:e2e`：真实浏览器、离线、响应式、字体、视觉和性能回归。
- Playwright 截图和测试产物写入忽略目录 `output/playwright/`。

## 生产预览

```bash
pnpm build
pnpm preview
```

生产预览同样固定为 <http://127.0.0.1:4176/>。

## 在线预览

GitHub Pages：<https://cytgit.github.io/qiuqiu-earth/>

## 项目结构

```text
src/app/                应用入口与页面状态
src/components/cosmos/  太阳—地球—月球场景
src/components/globe/   地球、国家、科学图层和灯光
src/components/scenes/  动物互动场景
src/content/            知识点、Schema 和国家数据
src/lib/                进度、语音、音频和浏览器能力
public/                 本地纹理、场景、抠图、语音和图标
scripts/                素材生成、下载和数据处理脚本
tests/                  Playwright 浏览器与性能测试
docs/delivery/          可公开交付的素材、验收和发布说明
```

## 素材与内容维护

- 知识点数据：`src/content/spots.ts`
- 内容 Schema：`src/content/schema.ts`
- 场景互动：`src/components/scenes/`
- 天体场景：`src/components/cosmos/SkyOrrery.tsx`
- 地球场景：`src/components/globe/EarthGlobe.tsx`
- 动物场景背景：`public/scenes/`
- 透明物体：`public/cutouts/`
- 中文语音：`public/audio/`
- 场景素材处理：`scripts/fetch_scene_assets.py`
- 语音生成：`scripts/generate_audio.py`
- 洋流快照：`scripts/fetch_ocean_currents.py`

修改内容后必须保证每条知识点拥有来源、审核状态、场景背景、语音和完整字幕。所有新增第三方素材都必须登记作者、来源、许可证和修改方式。

## 部署

项目是纯静态 PWA。将 `dist/` 部署到支持 HTTPS 的静态托管环境即可。发布时必须：

- 保留上一稳定版本和回滚包；
- 确保 Service Worker 缓存版本与构建版本一致；
- 检查 PWA 更新、离线打开和缓存清理；
- 对本项目默认保持本地交付，除非用户明确要求线上部署。

## 隐私

应用没有账号、广告、埋点或第三方追踪。应用只在本机 `localStorage` 中保存已发现的印章 ID 和首次引导完成状态。

## 贡献与安全

- 贡献流程：[CONTRIBUTING.md](CONTRIBUTING.md)
- 安全报告：[SECURITY.md](SECURITY.md)
- 行为准则：[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- 变更记录：[CHANGELOG.md](CHANGELOG.md)

不要在 Issue、PR、日志或截图中提交密码、令牌、私钥或个人信息。

## 许可证

项目自有源代码和原创资源使用 [MIT License](LICENSE)。第三方素材继续适用各自许可证，完整归属见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 文档

- [动物场景素材](docs/delivery/scene-assets.md)
- [摄影抠图素材](docs/delivery/cutout-assets.md)
- [宇宙场景素材](docs/delivery/space-assets.md)
- [地球科学图层素材](docs/delivery/earth-science-layer-assets.md)
- [验收证据](docs/delivery/acceptance-evidence.md)
- [发布说明](docs/delivery/release-notes.md)
- [后续优化项](docs/future-optimizations.md)
