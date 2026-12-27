# 地球科学图层素材与数据

- 生成日期：2026-12-13
- 运行时位置：`public/earth/`
- 运行时全部离线，不访问第三方接口。

## 云图

| 文件                    | 来源                                                                                                      | 许可证    | 处理                                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------- |
| `earth-day-2k.jpg`      | [Three.js Earth example textures](https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg)     | MIT       | 地球页与日地月场景共用的真实日间地表                                                                     |
| `earth-lights-2k.png`   | [Three.js Earth example textures](https://threejs.org/examples/textures/planets/earth_lights_2048.png)    | MIT       | 地球页与日地月场景共用的城市夜光                                                                         |
| `earth-clouds-2k.jpg`   | [Solar System Scope Earth clouds](https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg) | CC BY 4.0 | 2048×1024 默认自然云图；随地球自转，保留昼夜受光和轻微呼吸，NASA 实验纹理不进入运行时                    |
| `city-lights.json`      | 项目夜间灯光纹理                                                                                          | 项目生成  | 按 `0.15°` 空间分区提取 28,000 个真实亮像素，并施加确定性亚像素抖动；`scripts/extract_city_lights.swift` |
| `earth-normal-2k.jpg`   | [Three.js Earth normal map](https://threejs.org/examples/textures/planets/earth_normal_2048.jpg)          | MIT       | 地表法线                                                                                                 |
| `earth-specular-2k.jpg` | [Three.js Earth specular map](https://threejs.org/examples/textures/planets/earth_specular_2048.jpg)      | MIT       | 海洋高光与陆地粗糙度                                                                                     |

## 科学流线

| 文件                     | 数据来源                                                                                                                        | 许可证/使用边界                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `science-layers.json`    | [cambecc/earth](https://github.com/cambecc/earth) 中的 OSCAR 表层洋流样例与 NCEP GFS 10m 风场样例                               | 仓库 MIT；保留为回退数据与洋流交互标签，不作为默认真实流场                                              |
| `ocean-currents.json`    | [Copernicus Marine GLORYS12V1](https://data.marine.copernicus.eu/product/GLOBAL_MULTIYEAR_PHY_001_030/description) 表层 `uo/vo` | CMEMS；`2026-10` 月快照，离线降采样至 `0.5°`，署名 `E.U. Copernicus Marine Service Information (CMEMS)` |
| 同文件河流路径           | [HydroRIVERS v10 / HydroSHEDS](https://www.hydrosheds.org/products/hydrorivers)                                                 | 30条代表性主槽，按NEXT_DOWN拓扑校验下游方向                                                             |
| 同文件湖泊路径与多边形   | [HydroLAKES v10 / HydroSHEDS](https://www.hydrosheds.org/products/hydrolakes)                                                   | 24个代表性湖泊，面轮廓简化后随应用离线打包                                                              |
| `gfs-wind-snapshot.json` | 同一 NOAA GFS `10m + 850/700/500 hPa` 风场快照，经 [Open-Meteo](https://open-meteo.com/) 获取                                   | CC BY 4.0；署名 `Weather data by Open-Meteo.com`                                                        |
| `visual-wind-field.json` | 项目从本地静态云图结构张量生成的视觉风向场，GFS `700hPa` 仅用于方向符号和弱纹理回退                                             | 项目生成；保留为历史/实验回退，不驱动当前 GFS 10m 风粒子                                                |

默认洋流画面读取 `ocean-currents.json`：`GLORYS12V1` 表层 `uo/vo`，`2026-10` 月快照，离线降采样至 `0.5°`。`science-layers.json` 中 `2014-01-31` 的 12 条教学路径只作为不可见或极弱的交互热区，悬停/选中时才显示高亮，不得与真实流场同时作为常亮线条渲染。

该文件保留完整 `360 × 181` 历史 GFS 10m `U/V` 网格和 154 条流线：

- 两个分量各 `65,160` 个点。
- `scale = 100`，即存储整数 `100` 表示 `1.00 m/s`。
- 原始 GFS 样例文件 `713,591` bytes，SHA-256：`e3c37671f43e2550c4f420bd398d36400a927342fa0aba1a951d1bda17dc8995`。
- `science-layers.json` 由约 164KB 增至约 735KB。
- 154 条 `paths` 仅作为历史数据保留，当前地球场景不再渲染。
- 风场移动粒子读取项目生成的视觉风向场；`gfs-wind-snapshot.json` 提供速度和方向回退参考。
- 云层使用静态自然云图，随地球自转。

## 生成方式

```bash
python3 scripts/prepare_earth_layers.py
```

脚本会下载公开样例数据，提取主要冷暖洋流、全球风场流线和完整 GFS 10m `U/V` 网格，将自然地球河流与湖泊转为球面路径和湖泊多边形，并写入紧凑 JSON。

统一 GFS 风场快照由以下脚本生成：

```bash
python3 scripts/fetch_gfs_wind_snapshot.py
```

当前统一风场快照时间为 `2026-12-16T10:00`，一次请求保存 `10m + 850/700/500 hPa` 四层，使用 GFS 10° 教学网格，每层 648 点。

- 风场移动粒子使用 `10m` 网格做 U/V 双线性采样；云层运动继续使用同一快照的 `700hPa` 网格，两者高度不同但采样时间一致。
- 云层使用同一快照中的 `700hPa` 网格驱动有界流图运动。
- 两处共享同一 `sampleDate`；JSON 元信息保存 CC BY 4.0 许可和 Open-Meteo 署名。
- 云图本身仍为静态素材，只统一运动场时间，不代表云图内容与风场来自同一观测时刻。
- 演示加速为 1 秒真实时间对应 3 小时模拟时间。

NASA 云量与云顶高度派生纹理仅作为实验保留：

```bash
python3 scripts/experiments/fetch_nasa_cloud_texture.py
```

- 脚本输出到 `experiments/nasa-cloud/`，不进入 `public/`，不会被 PWA 预缓存。
- 默认云层不读取 NASA 元数据或派生纹理。
- 该实验保留用于未来独立评估，不作为当前视觉交付。

静态云图视觉风向由以下脚本生成（当前仅作为历史/实验回退，不驱动 10m 风粒子）：

```bash
python3 scripts/generate_visual_wind_field.py
```

- 对 `earth-clouds-2k.jpg` 做结构张量分析，估计云带切线。
- 使用 GFS `700hPa` 解决切线正反方向和弱纹理回退。
- 输出 `public/earth/visual-wind-field.json`，网格 `144×72`，约 90KB。
- 该字段只用于粒子视觉方向，不代表真实气象风向。

城市灯光点由以下脚本生成：

```bash
swift scripts/extract_city_lights.swift
```

城市灯光点使用真实夜间卫星纹理中的亮像素坐标：北纬映射为 `90° → -90°`，坐标为 `0.001°` 精度，并在所属采样单元内加入确定性亚像素抖动，避免固定经纬网格。每个点拥有独立相位，以 4.3–7.4 秒的正弦周期轻微呼吸；开启系统“减少动态效果”后保持静态。最终城市灯光完全由暖色普通混合点光绘制，不再叠加夜间底图中的城市亮斑。

洋流快照由以下脚本生成：

```bash
/private/tmp/qiuqiu-ocean-venv/bin/python scripts/fetch_ocean_currents.py \
  --date 2026-10 --resolution 0.5 --cache /private/tmp/qiuqiu-glorys-2026-10.npz
```

- 脚本只通过 HTTP Range 读取 CMEMS 月度 NetCDF 的两个表层变量，不下载完整 1.2GB 文件。
- 输出 `public/earth/ocean-currents.json`，`720 × 340` 点，约 2.1MB；陆地使用 `-32767` 填充值。
- `u/v` 以 `scale=1000` 保存为整数，运行时按局部 `u/v` 推进粒子，并根据纬向/经向方向区分暖流与寒流。

## 引用与说明

- 洋流：Copernicus Marine `GLOBAL_MULTIYEAR_PHY_001_030` / GLORYS12V1，快照 `2026-10`，离线 `0.5°` 降采样。
- 风场粒子：NOAA GFS via Open-Meteo，统一快照 `2026-12-16T10:00`，当前使用 `10m` 层。
- 云层：Solar System Scope 本地自然云图，随地球自转。
- 历史背景流线数据：NCEP GFS 10m wind，样例经 `cambecc/earth` 预处理；当前仅保留回退元数据/交互标签，不渲染常亮线条。
- 河流与湖泊：HydroRIVERS v10 / HydroLAKES v10，来源 HydroSHEDS；页面显示许可链接。
- 昼夜纹理继续使用项目现有 `earth-2k.jpg` 与 `earth-night-2k.jpg`，详细来源见 `space-assets.md`。
- 界面来源文案随图层开关显隐；风场关闭时，不显示 GFS 日期与 Open-Meteo 署名。
