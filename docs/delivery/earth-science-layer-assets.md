# 地球科学图层素材与数据

- 生成日期：2026-12-13
- 运行时位置：`public/earth/`
- 运行时全部离线，不访问第三方接口。

## 云图

| 文件                    | 来源                                                                                                      | 许可证    | 处理                                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------- |
| `earth-day-2k.jpg`      | [Three.js Earth example textures](https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg)     | MIT       | 地球页与日地月场景共用的真实日间地表                                                                     |
| `earth-lights-2k.png`   | [Three.js Earth example textures](https://threejs.org/examples/textures/planets/earth_lights_2048.png)    | MIT       | 地球页与日地月场景共用的城市夜光                                                                         |
| `earth-clouds-2k.jpg`   | [Solar System Scope Earth clouds](https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg) | CC BY 4.0 | 2048×1024 单层云图；700hPa GFS 风场驱动有界流图运动，并保留透明呼吸与极区衰减                            |
| `city-lights.json`      | 项目夜间灯光纹理                                                                                          | 项目生成  | 按 `0.15°` 空间分区提取 28,000 个真实亮像素，并施加确定性亚像素抖动；`scripts/extract_city_lights.swift` |
| `earth-normal-2k.jpg`   | [Three.js Earth normal map](https://threejs.org/examples/textures/planets/earth_normal_2048.jpg)          | MIT       | 地表法线                                                                                                 |
| `earth-specular-2k.jpg` | [Three.js Earth specular map](https://threejs.org/examples/textures/planets/earth_specular_2048.jpg)      | MIT       | 海洋高光与陆地粗糙度                                                                                     |

## 科学流线

| 文件                  | 数据来源                                                                                                   | 许可证/使用边界                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `science-layers.json` | [cambecc/earth](https://github.com/cambecc/earth) 中的 OSCAR 表层洋流样例与 NCEP GFS 10m 风场样例          | 仓库 MIT；页面标注教学样例日期，不代表实时数据   |
| 同文件河流与湖泊路径  | [Natural Earth 1:110m physical vectors](https://www.naturalearthdata.com/downloads/110m-physical-vectors/) | 公有领域                                         |
| `cloud-wind.json`     | NOAA GFS `850/700/500 hPa` 风场快照，经 [Open-Meteo](https://open-meteo.com/) 获取                         | CC BY 4.0；署名 `Weather data by Open-Meteo.com` |

当前样例日期：`2014-01-31`。该数据用于展示洋流和风场的运动方式与空间形态，不作为实时预报或精确科考数据。

风场数据现在同时保存完整 `360 × 181` GFS 10m `U/V` 网格：

- 两个分量各 `65,160` 个点。
- `scale = 100`，即存储整数 `100` 表示 `1.00 m/s`。
- 原始 GFS 样例文件 `713,591` bytes，SHA-256：`e3c37671f43e2550c4f420bd398d36400a927342fa0aba1a951d1bda17dc8995`。
- `science-layers.json` 由约 164KB 增至约 735KB。
- 风场移动粒子使用完整 U/V 网格进行双线性采样，方向和速度来自数据；154 条 `paths` 保留为低对比方向背景线。
- 风场为 `2014-01-31` 的 10m 教学样例，显示加速为 1 秒对应 3 小时，不代表实时或云层高度风。

## 生成方式

```bash
python3 scripts/prepare_earth_layers.py
```

脚本会下载公开样例数据，提取主要冷暖洋流、全球风场流线和完整 GFS 10m `U/V` 网格，将自然地球河流与湖泊转为球面路径和湖泊多边形，并写入紧凑 JSON。

云层高度风场由以下脚本生成：

```bash
python3 scripts/fetch_cloud_wind.py
```

当前云层风场快照时间为 `2026-12-16T09:15`，使用 GFS 10° 教学网格，三层各 648 点。JSON 元信息保存 CC BY 4.0 许可和 Open-Meteo 署名；云层当前使用 700hPa 层驱动，界面状态区已加入署名链接。云图本身仍为静态素材，不代表同一时刻的卫星云图。

城市灯光点由以下脚本生成：

```bash
swift scripts/extract_city_lights.swift
```

城市灯光点使用真实夜间卫星纹理中的亮像素坐标：北纬映射为 `90° → -90°`，坐标为 `0.001°` 精度，并在所属采样单元内加入确定性亚像素抖动，避免固定经纬网格。每个点拥有独立相位，以 4.3–7.4 秒的正弦周期轻微呼吸；开启系统“减少动态效果”后保持静态。最终城市灯光完全由暖色普通混合点光绘制，不再叠加夜间底图中的城市亮斑。

## 引用与说明

- 洋流：OSCAR surface currents，样例经 `cambecc/earth` 预处理。
- 风场：NCEP GFS 10m wind，样例经 `cambecc/earth` 预处理。
- 河流与湖泊：Made with Natural Earth。
- 昼夜纹理继续使用项目现有 `earth-2k.jpg` 与 `earth-night-2k.jpg`，详细来源见 `space-assets.md`。
