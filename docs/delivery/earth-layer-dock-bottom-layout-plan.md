# 科学图层面板下移与返回提示重排方案

- 日期：2026-12-29
- 状态：待确认
- 目标：把整个科学图层面板下移到底部区域；“缩小地球返回日地月”提示放在面板正上方。

## 当前结构问题

- `EarthLayerDock` 位于 `.globe-stage` 内部，而 `.globe-stage` 只占中间内容行，无法真正贴近视口底边。
- `earth-return-hint` 位于外层网格第 3 行，与科学图层 Dock 不在同一布局上下文，无法稳定形成“提示在面板上方”的关系。
- 桌面和竖屏依赖不同的绝对定位，面板与提示没有统一的组合容器。

## 实现方案

### 1. 建立底部组合容器

- 在 `App` 中新增 `.earth-bottom-stack`，作为地球视图底部的统一布局容器。
- 将 `earth-return-hint` 和 `EarthLayerDock` 放入同一容器，顺序为：
  1. 返回提示。
  2. 科学图层面板。
- 只有视野中没有知识卡或引导时显示科学图层面板；返回提示在所有地球视图下继续显示。
- `.earth-bottom-stack` 直接挂在 `.explorer-shell` 下，使用绝对定位相对整个视口高度布局。

### 2. 下移面板

- 桌面端 `.earth-bottom-stack`：`bottom: 8px`，水平位置和宽度沿用当前 Dock 的左侧对齐与最大宽度。
- 面板从 `.globe-stage` 内部移出，Dock 自身取消 `position: absolute` 和旧的 `bottom/left`。
- 返回提示与面板间距使用 `8px`，提示水平居中于面板上方。
- 竖屏端容器左右 `16px`、底部 `8px`，继续保留横向图层滚动。
- 使用安全区兜底：`bottom: max(8px, env(safe-area-inset-bottom))`。

### 3. 保持现有行为

- 科学图层面板、图层开关、数据来源说明和返回逻辑保持不变。
- 返回提示仍支持 `缩小地球返回日地月` 与 `正在返回日地月` 两种状态。
- 选中知识点或进入引导时只隐藏 Dock，返回提示继续可见。
- 不修改地球渲染、图层状态、知识卡、响应式网格和其他页面。

## 改动范围

- `src/app/App.tsx`
  - 新增 `.earth-bottom-stack`。
  - 移动 `earth-return-hint` 和 `EarthLayerDock` 的渲染位置。
- `src/styles/global.css`
  - 新增底部组合容器样式。
  - 调整 `.earth-return-hint` 和 `.earth-layer-dock` 的定位、宽度与响应式规则。
- `tests/earth-layers.spec.ts`
  - 验证科学图层面板仍可用。
- `tests/visual.spec.ts`
  - 验证面板底部距离、提示位于面板上方、两者不重叠、桌面和竖屏无横向溢出。
- `docs/delivery/earth-layer-dock-bottom-layout-acceptance.md`
  - 记录验收和回滚。

## 风险与回滚

- 风险：面板移出 `.globe-stage` 后，桌面详情布局或返回动画的淡出范围可能变化。
- 控制：将 `.earth-bottom-stack` 纳入地球返回状态的淡出规则，并验证详情布局。
- 风险：竖屏下 Dock 高度和来源说明可能挤压返回提示。
- 控制：使用 flex 纵向布局和安全区底部距离，检查常见桌面、平板和竖屏尺寸。
- 回滚：恢复 Dock 和提示到原渲染位置及原 CSS 定位即可，可通过单个提交整体 revert。

## 验证

- 科学图层面板贴近视口底边，闪烁按钮与底部间距符合设计值。
- 返回提示完整位于面板上方，与面板之间约有 `8px` 间距且不重叠。
- 桌面、横屏、竖屏下均无横向或纵向溢出。
- 科学图层面板开关、来源说明、返回动画和知识卡布局保持正常。
- `format:check`、TypeScript、Vitest、目标 Playwright、构建全部通过。
- 仅本地提交，不推送。

## 实施阶段

1. 在 `App` 中建立底部组合容器并迁移返回提示与 Dock。
2. 调整桌面与响应式 CSS，使面板贴近底边且提示位于面板上方。
3. 更新浏览器几何测试，验证底距、提示位置和无重叠。
4. 执行桌面、平板、竖屏视觉检查及完整回归。
5. 更新验收记录并仅本地提交。
