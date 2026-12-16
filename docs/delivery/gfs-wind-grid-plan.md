# GFS 风场 U/V 网格实施计划

**Goal:** 在保持现有风场流线渲染不变的前提下，保存完整 GFS 10m 风场 U/V 网格。

**Architecture:** 扩展 `science-layers.json` 的 `wind.grid`，使用 0.01m/s 整数缩放保存两个 65,160 点扁平数组；TypeScript 数据契约和测试同步固定网格结构。

**Tech Stack:** Python 数据生成、JSON、TypeScript、Vitest、Vite。

---

### Task 1: 扩展生成脚本

**Files:**

- Modify: `scripts/prepare_earth_layers.py`

- [x] 读取 U/V 两个 GRIB JSON 记录。
- [x] 校验分量名称、网格尺寸和数据长度。
- [x] 输出 `grid`，包含经纬范围、步长、`scale=100`、`u`、`v`。
- [x] 保留现有风场流线 `paths`。

### Task 2: 升级本地数据契约

**Files:**

- Modify: `public/earth/science-layers.json`
- Modify: `src/components/globe/earthScience.ts`
- Create: `src/components/globe/earthScience.test.ts`

- [x] 数据版本升级为 `2`。
- [x] 保存 360×181 完整网格。
- [x] TypeScript 增加 `EarthWindVectorGrid`。
- [x] 测试校验尺寸、方向、缩放和首点数值。

### Task 3: 验证与文档

**Files:**

- Modify: `docs/delivery/earth-science-layer-assets.md`
- Modify: `docs/delivery/acceptance-evidence.md`

- [x] 验证 U/V 数组各有 65,160 个点。
- [x] 运行 TypeScript、Vitest、生产构建和 PWA 生成。
- [x] 记录原始文件哈希、体积变化和数据边界。

### Task 4: 本地提交

- [x] 只提交本地，不执行 `git push`。
