# 大气晨昏硬边修复方案

- 日期：2026-12-24
- 状态：已执行，待用户验收
- 范围：家园地球体积大气层的昼夜交界光照

## 问题现象

昼夜交界的外层大气出现可见的三角状硬边。大气已经显示出散射渐变，但局部仍像被直线切断，且与地表、云层和城市灯光的晨昏变化不同步。

## 原因分析

- 地表、云层和城市灯光使用共享晨昏函数 `smoothstep(-0.14, 0.22, sunDot)`。
- 当前体积大气的太阳可见性使用二值判断：太阳射线与地球相交时可见度为 `0`，否则为 `1`。
- 该二值判断在晨昏线附近形成阶跃，Raymarching 采样后会表现为明显的光照切边或楔形暗区。
- 当前晨昏暖色项使用独立的 `abs(sunFacing)` 权重，也可能在交界附近强化突兀边界。

## 修改目标

- 大气层复用与地表、云层、城市灯光相同的晨昏函数。
- 移除大气太阳可见性的二值切换，改为连续过渡。
- 让晨昏暖色只在受光侧平滑出现，避免夜侧残留硬边。
- 不提高采样次数，不改变现有大气颜色基调、透明度和性能上限。

## 非目标

- 不重新设计 Rayleigh/Mie 参数。
- 不加入多次散射、实时气象或云层体积消光。
- 不调整昼夜周期、城市灯光位置或云层纹理。

## 实施方案

1. 在体积大气主采样循环中只计算一次 `sunFacing`，并使用 `smoothstep(EARTH_TERMINATOR_START, EARTH_TERMINATOR_END, sunFacing)` 生成太阳可见性。
2. 保留太阳方向大气消光 `sunTransmittance`，但不再使用 `groundHit > 0` 的二值地影判断。
3. 将晨昏暖色权重改为受光侧透明渐变，使其在晨昏区间内连续达到峰值并在夜侧平滑归零。
4. 保持 `dayNight` 图层关闭时的均匀环境光照逻辑不变。

## 涉及文件

- `src/components/globe/earthVisuals.ts`
- `src/components/globe/earthVisuals.test.ts`
- `src/components/globe/EarthGlobe.tsx`（仅在被需要时增加可验证状态，不改变交互）
- `src/components/globe/EarthGlobe.test.tsx`
- `docs/delivery/earth-atmosphere-volume-design.md`

## 影响面与风险

- 无接口、数据结构、持久化或资源文件变更。
- Shader 分支数量不增加，采样次数不变，预计性能与当前版本一致。
- 风险是晨昏带可能变亮或变宽；只替换权重函数，不回退颜色系数和采样配置。
- 若视觉效果不合格，回滚到当前提交 `8571d1d` 即可。

## 验证计划

- Shader 契约测试：确认无二值 `groundHit > 0.0` 判断，并存在共享晨昏函数。
- 单元测试：`pnpm test`。
- 类型与格式：`pnpm check`、`pnpm format:check`。
- 生产构建：`pnpm build`。
- 浏览器回归：`pnpm test:e2e`。
- 截图检查：昼面、晨昏和夜面各至少一个时间点，重点检查原截图红框位置的硬边是否消失。
- 性能检查：确认动画帧率保持在 `60fps` 左右且无 Shader 编译错误。

## 回滚

恢复当前提交 `8571d1d` 中的大气 Shader 和测试即可；无数据迁移。
