> 2026-12-18 后续决策：该 NASA 地形纹理方案已从默认运行时停用，脚本和设计仅作为实验保留；默认云层已回退到 `earth-clouds-2k.jpg`，详见 `cloud-stable-baseline-design.md`。

> 2026-12-18 后续修订：B 通道已改为中性通道，R/G 通道使用加权合成和半径 2 空间羽化，云 Shader 改为单次采样并增加极区保护，详见 `cloud-polar-stretch-design.md`。

# 云顶高度纹理设计

- 状态：已实现
- 日期：2026-12-18
- 范围：用 NASA Cloud Top Height 为云层生成真实起伏和明暗，替代平板白色覆盖率贴图
- 非范围：体积云 Raymarching、逐小时卫星云图、真实云粒子

## 问题根因

`MODIS_Aqua_Cloud_Fraction_Day` 是“网格中云覆盖百分比”的科学数据，不是云层图像。

- 主日有效覆盖 `95.77%`
- 有效区域平均云量 `74.78%`
- 大部分合成像素接近 `100%` 覆盖率

直接把它映射为白色 Alpha 后，只能得到边界平滑的大块白色覆盖层。降低透明度只会让白块变淡，不能产生云顶纹理。

## 选定数据组合

### 覆盖范围

- 产品：`MODIS_Aqua_Cloud_Fraction_Day`
- 色板：<https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_Cloud_Fraction.xml>

### 云顶纹理

- 产品：`MODIS_Aqua_Cloud_Top_Height_Day`
- 色板：<https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_VIIRS_Cloud_Top_Height.xml>
- 数据范围：`0–12000m`
- 单日覆盖：`77.74%`
- 两日合成覆盖：`91.31%`
- 三日合成覆盖：`95.41%`

Cloud Optical Thickness 的纹理更丰富，但单日覆盖仅 `34.45%`，三日约 `71%`，缺口过大，因此本轮不采用。

## 生成纹理

脚本 `scripts/fetch_nasa_cloud_texture.py` 同时请求两个产品，并按“最新有效像素优先”进行三日合成。

输出：`public/textures/earth-clouds-topography.png`

- 尺寸：`1536 × 768`
- 格式：RGB PNG
- 大小：`2,343,786 bytes`
- R：Cloud Fraction，归一化到 `0–1`
- G：Cloud Top Height，按 `0–12000m` 归一化
- B：由云顶高度邻域差生成的局部起伏，`128` 为平坦基线
- Alpha：不存储，纹理始终不透明；透明程度完全由 Shader 计算

当前合成结果：

- 主日期：`2026-12-16`
- 日期范围：`2026-12-14` 至 `2026-12-16`
- 云覆盖有效率：`99.80%`
- 云顶高度有效率：`95.41%`
- 未知色板颜色：`0`

## Shader 设计

- R 通道决定云覆盖范围
- G 通道决定云顶高度：
  - 低云偏灰蓝
  - 高云偏冷白
  - 低云透明度更低
- B 通道决定局部起伏亮度：
  - 云顶边缘和褶皱产生明暗
  - 避免整片云呈单一亮度
- 使用 `heightMask` 和 `relief` 共同调制云密度，而不是只调整体透明度

核心映射：

```glsl
float heightMask = smoothstep(0.04, 0.72, cloudTopHeight);
float cloud = smoothstep(0.30, 0.85, coverage);
cloud *= mix(0.28, 1.12, heightMask);
cloud *= 0.62 + relief * 0.76;
```

基础透明度：`0.18`。

## 运行时接线

- 元数据版本升级为 `2`。
- 同时保存 `cloudFractionProduct` 与 `cloudTopHeightProduct`。
- 纹理路径改为 `/textures/earth-clouds-topography.png`。
- 场景属性增加：
  - `data-cloud-height-coverage="0.9541"`
  - `data-cloud-texture-channels="fraction,height,relief"`
- 风场粒子与云层继续统一使用 `700hPa`。
- 加载失败继续回退原有静态云图。

## 风险与回退

| 风险                   | 影响                   | 缓解                                         |
| ---------------------- | ---------------------- | -------------------------------------------- |
| 云顶高度仍有少量缺口   | 局部云层细节不足       | 三日合成；缺失像素使用中性高度               |
| 低云偏暗               | 云层显得灰重           | 使用云顶高度与起伏着色，截图校准颜色与透明度 |
| 纹理体积增加           | PWA 体积增加           | 降至 1536×768 RGB，最终约 2.29MiB            |
| 云顶高度不是可见光照片 | 不能称作卫星真彩色照片 | UI 明确写“云量/云顶高度观测”                 |
| 合成日期跨度三天       | 不是同一时刻快照       | 状态显示日期范围，不声称实时                 |

回退方式：恢复 `earth-clouds-observed-2k.png` 与单一 `r` 通道云量 Shader；原静态云图继续保留。

## 验收标准

- 云顶高度三日覆盖率不低于 `95%`。
- 纹理包含 R/G/B 三类云信息。
- 截图中的云层具有持续起伏和明暗，不再是一整块纯白平面。
- 风场与云层继续使用同一 700hPa 网格。
- 云层与风场同时开启不低于 30fps。
- PWA、离线、Vitest、Playwright、TypeScript、Prettier 和构建通过。
- 仅本地提交，不推送。
