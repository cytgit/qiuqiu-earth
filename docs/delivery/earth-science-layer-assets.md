# 地球科学图层素材与数据

- 生成日期：2026-12-13
- 运行时位置：`public/earth/`
- 运行时全部离线，不访问第三方接口。

## 云图

| 文件                          | 来源                                                                                                      | 许可证                      | 处理                                                                                                              |
| ----------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `earth-day-2k.jpg`            | [Three.js Earth example textures](https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg)     | MIT                         | 地球页与日地月场景共用的真实日间地表                                                                              |
| `earth-lights-2k.png`         | [Three.js Earth example textures](https://threejs.org/examples/textures/planets/earth_lights_2048.png)    | MIT                         | 地球页与日地月场景共用的城市夜光                                                                                  |
| `earth-clouds-2k.jpg`         | [Solar System Scope Earth clouds](https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg) | CC BY 4.0                   | 2048×1024 静态回退云图；NASA 云量元数据或纹理失败时使用                                                           |
| `earth-clouds-topography.png` | NASA GIBS `MODIS_Aqua_Cloud_Fraction_Day` + `MODIS_Aqua_Cloud_Top_Height_Day`                             | NASA Media Usage Guidelines | 三日云量与云顶高度合成；1536×768 RGB PNG，R覆盖、G云顶高度，B为中性通道；云量覆盖 `99.80%`、云顶高度覆盖 `95.52%` |
| `city-lights.json`            | 项目夜间灯光纹理                                                                                          | 项目生成                    | 按 `0.15°` 空间分区提取 28,000 个真实亮像素，并施加确定性亚像素抖动；`scripts/extract_city_lights.swift`          |
| `earth-normal-2k.jpg`         | [Three.js Earth normal map](https://threejs.org/examples/textures/planets/earth_normal_2048.jpg)          | MIT                         | 地表法线                                                                                                          |
| `earth-specular-2k.jpg`       | [Three.js Earth specular map](https://threejs.org/examples/textures/planets/earth_specular_2048.jpg)      | MIT                         | 海洋高光与陆地粗糙度                                                                                              |

## 科学流线

| 文件                     | 数据来源                                                                                                   | 许可证/使用边界                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `science-layers.json`    | [cambecc/earth](https://github.com/cambecc/earth) 中的 OSCAR 表层洋流样例与 NCEP GFS 10m 风场样例          | 仓库 MIT；页面标注教学样例日期，不代表实时数据   |
| 同文件河流与湖泊路径     | [Natural Earth 1:110m physical vectors](https://www.naturalearthdata.com/downloads/110m-physical-vectors/) | 公有领域                                         |
| `gfs-wind-snapshot.json` | 同一 NOAA GFS `10m + 850/700/500 hPa` 风场快照，经 [Open-Meteo](https://open-meteo.com/) 获取              | CC BY 4.0；署名 `Weather data by Open-Meteo.com` |

`science-layers.json` 的洋流与背景流线样例日期为 `2014-01-31`，仅用于展示洋流和背景方向线的空间形态，不作为实时预报或精确科考数据。

该文件保留完整 `360 × 181` 历史 GFS 10m `U/V` 网格和 154 条流线：

- 两个分量各 `65,160` 个点。
- `scale = 100`，即存储整数 `100` 表示 `1.00 m/s`。
- 原始 GFS 样例文件 `713,591` bytes，SHA-256：`e3c37671f43e2550c4f420bd398d36400a927342fa0aba1a951d1bda17dc8995`。
- `science-layers.json` 由约 164KB 增至约 735KB。
- 154 条 `paths` 仅作为历史数据保留，当前地球场景不再渲染。
- 风场移动粒子与云层统一读取统一快照的 `700hPa` 网格。

## 生成方式

```bash
python3 scripts/prepare_earth_layers.py
```

脚本会下载公开样例数据，提取主要冷暖洋流、全球风场流线和完整 GFS 10m `U/V` 网格，将自然地球河流与湖泊转为球面路径和湖泊多边形，并写入紧凑 JSON。

云层高度风场由以下脚本生成：

```bash
python3 scripts/fetch_gfs_wind_snapshot.py
```

当前统一风场快照时间为 `2026-12-16T10:00`，一次请求保存 `10m + 850/700/500 hPa` 四层，使用 GFS 10° 教学网格，每层 648 点。

- 风场移动粒子使用 `700hPa` 网格做 U/V 双线性采样，与云层方向一致。
- 云层使用同一快照中的 `700hPa` 网格驱动有界流图运动。
- 两处共享同一 `sampleDate`；JSON 元信息保存 CC BY 4.0 许可和 Open-Meteo 署名。
- 云图本身仍为静态素材，只统一运动场时间，不代表云图内容与风场来自同一观测时刻。
- 演示加速为 1 秒真实时间对应 3 小时模拟时间。

NASA 云量观测与云顶高度纹理由以下脚本生成：

```bash
python3 scripts/fetch_nasa_cloud_texture.py
```

- 数据平台：NASA EOSDIS GIBS。
- 产品：`MODIS_Aqua_Cloud_Fraction_Day` 与 `MODIS_Aqua_Cloud_Top_Height_Day`。
- 当前主日期：`2026-12-16`，与 `12-14`、`12-15` 做三日合成。
- 单日云量覆盖率约为 `95.77%`、`95.89%`、`93.00%`，三日合成覆盖率 `99.80%`。
- 云顶高度单日覆盖率约为 `77.74%`、`77.88%`、`76.08%`，三日合成覆盖率 `95.41%`。
- 云量色板被反算为 `0–100%`；云顶高度色板被反算为 `0–12000m`。
- 输出纹理的 R 通道为云量覆盖，G 通道为低通云顶高度，B 通道为中性值；Shader 不读取 B。
- 元数据文件为 `public/earth/cloud-observation.json`。
- 运行时不访问 NASA；元数据或纹理异常时自动回退 `earth-clouds-2k.jpg`。

城市灯光点由以下脚本生成：

```bash
swift scripts/extract_city_lights.swift
```

城市灯光点使用真实夜间卫星纹理中的亮像素坐标：北纬映射为 `90° → -90°`，坐标为 `0.001°` 精度，并在所属采样单元内加入确定性亚像素抖动，避免固定经纬网格。每个点拥有独立相位，以 4.3–7.4 秒的正弦周期轻微呼吸；开启系统“减少动态效果”后保持静态。最终城市灯光完全由暖色普通混合点光绘制，不再叠加夜间底图中的城市亮斑。

## 引用与说明

- 洋流：OSCAR surface currents，样例经 `cambecc/earth` 预处理。
- 风场粒子与云层运动：NOAA GFS via Open-Meteo，统一快照 `2026-12-16T10:00`。
- 云量观测与云顶高度纹理：NASA EOSDIS GIBS / MODIS Aqua，三日合成 `2026-12-14` 至 `2026-12-16`。
- 历史背景流线数据：NCEP GFS 10m wind，样例经 `cambecc/earth` 预处理；当前不渲染。
- 河流与湖泊：Made with Natural Earth。
- 昼夜纹理继续使用项目现有 `earth-2k.jpg` 与 `earth-night-2k.jpg`，详细来源见 `space-assets.md`。
