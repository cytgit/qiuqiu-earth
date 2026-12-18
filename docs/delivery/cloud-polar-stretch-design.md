> 2026-12-18 后续决策：该 NASA 云纹理路径已停用，默认运行时不加载云顶纹理；本次单次采样、极区保护等思路保留为实验记录，稳定默认见 `cloud-stable-baseline-design.md`。

# 云层重影与全球拉伸修正设计

- 状态：已实现
- 日期：2026-12-18
- 范围：消除同一云图双相采样造成的重影，并缓解云顶纹理在全球和极区的拉伸感
- 非范围：重建真实体积云、实时逐小时云图、修改 NASA 原始纹理投影

## 场景审计

地球场景只有一个可见云层球壳：

```text
customLayerData -> cloud x 1
```

云影和城市灯光只是复用同一份云纹理，不构成额外云层。大气层另有低层和高层两个球壳，但属于大气光晕。

视觉上像贴了多层，主要来自云 Shader 对同一张云图进行了两个时间相位采样：

- `phase0`
- `phase1`
- 交叉混合

两个采样位置不同，会形成双重云影和多层贴图感。

## 全球拉伸根因

- NASA 云纹理是经纬度投影，在球面上必然高纬压缩。
- 旧的 B 通道使用单像素邻域差分，云顶高频起伏被投影放大后形成条带。
- 双相采样又复制了这些条带，使中纬度和极区都出现重影。
- 三日合成虽填补轨道空隙，但局部云顶高度突变仍会放大拉丝感。

## 修复实现

### 单次云纹理采样

移除 `phase0/phase1` 双图混合，只保留一个 `cloudUv` 和一个 `cloudSample`。

风场驱动改为有界正弦运动：

```glsl
float motionPhase = 0.5 - 0.5 * cos(time * 0.0000349066);
vec2 cloudUv = fract(vUv - displacement * (motionPhase - 0.5) * polarMotion);
```

- 不再复制第二张云影。
- 运动始终有界。
- 地球自转仍带动整层云同步旋转。

### 去缝与抗拉丝纹理

最终版本不再让 B 通道参与可见云层：

- R 通道保留云覆盖。
- G 通道保留云顶高度，并做空间低通。
- B 通道写入中性值 `128`，Shader 不读取 B。
- 三日合成改为新日期权重 `1.0 / 0.75 / 0.5` 的加权融合。
- 合成后对 R/G 通道执行半径 `2` 的空间羽化，削弱日期接缝和扫描带。
- 元数据版本升级为 `4`。
- `compositeMode="weighted-average"`。
- `seamFeatherRadiusPixels=2`。

### 极区细节保护

```glsl
float polarDistance = min(vUv.y, 1.0 - vUv.y);
float polarDetail = smoothstep(0.04, 0.20, polarDistance);
float polarOpacity = smoothstep(0.01, 0.16, polarDistance);
float polarMotion = smoothstep(0.04, 0.22, polarDistance);
```

- 高纬云顶高度逐渐回到中性值。
- B 通道起伏逐渐消失。
- 极区风场 UV 位移衰减。
- 极点附近只保留淡云，不显示放射状细节。

### 全球拉丝处理

B 通道不再参与云层密度和颜色。云层只使用 R 覆盖与 G 云顶高度；高度纹理先经过空间羽化，再以低频方式影响云色和密度。这样不再产生强烈横向条带和块状切边。

## 场景属性

新增：

```text
data-cloud-sampling="single"
data-polar-cloud-fade="on"
```

继续保留：

```text
data-cloud-texture-channels="fraction,height,relief"
data-cloud-height-coverage="0.9541"
```

## 风险与回退

| 风险                   | 影响               | 缓解                             |
| ---------------------- | ------------------ | -------------------------------- |
| 单相采样降低方向连续性 | 云层运动更柔和     | 使用低频正弦往返，避免双图重影   |
| 极区淡出过多           | 极地云层存在感降低 | 保留低透明度大尺度云带           |
| 起伏权重降低           | 云顶细节变弱       | 保留云顶高度明暗，只减少高频拉丝 |
| 三日合成局部接缝       | 少量条带仍在       | 半径 4 低通并持续截图检查        |

回退方式：恢复双相采样和半径 1 的 B 通道起伏；风场 700hPa 与云纹理数据不变。

## 验收标准

- 场景只有一个云层球壳。
- Shader 不再包含 `phase0/phase1` 双云图采样。
- Shader 不再读取 `cloudSample.b`。
- 三日合成使用加权融合，R/G 纹理使用半径 2 空间羽化。
- 极区 detail、opacity、motion 三层保护存在。
- 中纬度截图不再出现明显多层重影。
- 云层与风场同时开启不低于 30fps。
- 离线、PWA、Vitest、Playwright、TypeScript、Prettier 和构建通过。
- 仅本地提交，不推送。
