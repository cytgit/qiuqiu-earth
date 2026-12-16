# 地球云层与河流视觉优化实施计划

**Goal:** 修复云图失真和自转不同步，恢复湖泊青蓝色与较低高度，并增强河流水流识别。

**Architecture:** 使用 2K 本地云图并直接在球面 UV 上采样；河流通过路径虚线动画表现水流，不修改科学图层数据结构。

**Tech Stack:** React 19、Three.js、react-globe.gl、Vitest、Playwright、Vite。

---

### Task 1: 固定云层素材与同步契约

**Files:**

- Modify: `scripts/fetch_earth_textures.py`
- Replace: `public/textures/earth-clouds-2k.png` → `public/textures/earth-clouds-2k.jpg`
- Modify: `src/components/globe/EarthGlobe.tsx`
- Modify: `src/components/globe/earthVisuals.ts`
- Modify: `src/components/globe/earthVisuals.test.ts`
- Modify: `src/content/assets.test.ts`

- [ ] 下载 Solar System Scope 2048×1024 地球云图。
- [ ] 云层 Shader 直接采样 `texture2D(cloudMap, vUv).r`。
- [ ] 删除 UV 漂移、双重采样和空间扭曲。
- [ ] 保留 2% 透明度呼吸与极区衰减。
- [ ] 运行 `pnpm vitest run src/components/globe/earthVisuals.test.ts src/content/assets.test.ts`。

### Task 2: 恢复湖泊并增强河流

**Files:**

- Modify: `src/components/globe/earthVisuals.ts`
- Modify: `src/components/globe/EarthGlobe.tsx`

- [ ] 湖泊路径恢复青蓝色。
- [ ] 湖泊多边形高度从 `0.012` 降至 `0.006`。
- [ ] 河流增加蓝色光晕、较粗主体和移动虚线高光。
- [ ] 减少动效模式关闭河流虚线动画。

### Task 3: 浏览器与素材验证

**Files:**

- Modify: `tests/visual.spec.ts`
- Modify: `docs/delivery/space-assets.md`
- Modify: `THIRD_PARTY_NOTICES.md`

- [ ] 断言 `data-cloud-anchor=globe-surface`。
- [ ] 断言河流在普通模式下为 `flowing`，减少动效下为 `static`。
- [ ] 保存自转前后云层与河流截图。
- [ ] 运行完整 Prettier、TypeScript、Vitest、构建和 Playwright。

### Task 4: 文档与交付

**Files:**

- Modify: `docs/delivery/acceptance-evidence.md`
- Modify: `docs/delivery/release-notes.md`

- [ ] 更新素材来源、许可证、验收结果和已知限制。
- [ ] 提交、推送并验证 GitHub CI。
