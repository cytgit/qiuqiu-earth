# 移除大气层开关方案

- 日期：2026-12-29
- 状态：待确认
- 目标：保留科学图层面板和除大气层外的全部开关，仅移除“大气层”开关，并让大气效果固定开启。

## 方案

- `EarthLayerDock` 继续保留，显示昼夜、云层、洋流、河流与湖泊、风场、城市灯光开关。
- 从 `earthLayerDefinitions` 中移除大气层条目，因此面板不再渲染“大气层图层”开关。
- `EarthLayerState` 继续保留 `atmosphere` 字段，避免扩大 `EarthGlobe` 和来源说明的改动范围。
- `readEarthLayerState()` 无条件将 `atmosphere` 规范化为 `true`，即使旧本地存储中曾设置为 `false`。
- `EarthGlobe` 继续使用现有的大气材质、昼夜散射、云层遮挡和层高逻辑，不修改 Shader 或视觉参数。
- 科学图层面板标题继续保留，数量从 `x/6` 调整为 `x/5`。

## 非目标

- 不删除 `EarthLayerDock`、`useEarthLayerState` 或其他图层开关。
- 不改变云层、洋流、河流湖泊、风场、昼夜和城市灯光的开关与持久化行为。
- 不修改大气 Shader、数据源、来源署名或图层高度。
- 不新增替代的大气设置入口。
- 不部署线上环境。

## 改动范围

- `src/content/earthLayers.ts`
  - 从科学图层定义中移除 `atmosphere`。
  - 本地状态读取时将 `atmosphere` 固定为 `true`。
- `src/components/globe/EarthLayerDock.tsx`
  - 移除大气层图标映射和开关项；面板、昼夜开关、其余五项开关和图例保持。
- `src/components/globe/EarthLayerDock.test.tsx`
  - 开关数量调整为 6；断言不存在大气层开关；其余开关继续可操作。
- `src/content/earthLayers.test.ts`
  - 增加回归：旧存储为 `atmosphere: false` 时，读取结果仍为 `true`。
- `tests/earth-layers.spec.ts`
  - 断言科学图层区域仍存在，但无大气层开关。
  - 验证其余图层开关仍可切换并持久化，`data-atmosphere` 始终为 `on`。
- `docs/delivery/earth-atmosphere-control-removal-acceptance.md`
  - 记录验收与回滚。

## 风险与回滚

- 风险：移除定义后开关数量、键盘顺序或响应式布局发生偏移。
- 控制：检查桌面与竖屏布局、开关数量、可访问名称和横向溢出。
- 风险：旧本地存储可能仍保存 `atmosphere: false`。
- 控制：读取状态时统一规范化为 `true`，并新增存储回归测试。
- 回滚：恢复大气层定义和读取逻辑即可，可通过单个提交整体 revert。

## 验证

- 科学图层面板和昼夜开关仍可见。
- 面板不再出现“大气层图层”开关。
- 云层、洋流、河流湖泊、风场、城市灯光开关仍可切换并持久化。
- `data-atmosphere` 始终为 `on`，大气边缘和晨昏散射可见。
- 旧存储中 `atmosphere: false` 不会关闭大气。
- 桌面和竖屏无横向溢出，面板布局正常。
- `format:check`、TypeScript、Vitest、目标 Playwright、构建全部通过。
- 仅本地提交，不推送。

## 实施阶段

1. 修改图层定义和存储规范化，移除大气层开关入口。
2. 更新 Dock 单元测试和图层状态测试。
3. 更新 Playwright 交互、持久化和大气固定开启测试。
4. 执行桌面/竖屏视觉检查、完整回归与提交树验证。
5. 更新验收记录并仅本地提交。
