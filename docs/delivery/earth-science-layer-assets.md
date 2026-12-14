# 地球科学图层素材与数据

- 生成日期：2026-12-13
- 运行时位置：`public/earth/`
- 运行时全部离线，不访问第三方接口。

## 云图

| 文件 | 来源 | 许可证 | 处理 |
|---|---|---|---|
| `earth-day-2k.jpg` | [Three.js Earth example textures](https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg) | MIT | 地球页与日地月场景共用的真实日间地表 |
| `earth-lights-2k.png` | [Three.js Earth example textures](https://threejs.org/examples/textures/planets/earth_lights_2048.png) | MIT | 地球页与日地月场景共用的城市夜光 |
| `earth-clouds-2k.png` | [Three.js Earth example textures](https://threejs.org/examples/textures/planets/earth_clouds_1024.png) | MIT | 厚云和薄云两层使用同一真实云图的不同尺度与旋转 |
| `city-lights.json` | 项目夜间灯光纹理 | 项目生成 | 提取约 3,200 个城市亮度簇；`scripts/extract_city_lights.swift` |
| `earth-normal-2k.jpg` | [Three.js Earth normal map](https://threejs.org/examples/textures/planets/earth_normal_2048.jpg) | MIT | 地表法线 |
| `earth-specular-2k.jpg` | [Three.js Earth specular map](https://threejs.org/examples/textures/planets/earth_specular_2048.jpg) | MIT | 海洋高光与陆地粗糙度 |

## 科学流线

| 文件 | 数据来源 | 许可证/使用边界 |
|---|---|---|
| `science-layers.json` | [cambecc/earth](https://github.com/cambecc/earth) 中的 OSCAR 表层洋流样例与 NCEP GFS 10m 风场样例 | 仓库 MIT；页面标注教学样例日期，不代表实时数据 |
| 同文件河流与湖泊路径 | [Natural Earth 1:110m physical vectors](https://www.naturalearthdata.com/downloads/110m-physical-vectors/) | 公有领域 |

当前样例日期：`2014-01-31`。该数据用于展示洋流和风场的运动方式与空间形态，不作为实时预报或精确科考数据。

## 生成方式

```bash
python3 scripts/prepare_earth_layers.py
```

脚本会下载公开样例数据，提取主要冷暖洋流和全球风场流线，将自然地球河流与湖泊转为球面路径和湖泊多边形，并写入紧凑 JSON。

城市灯光点由以下脚本生成：

```bash
swift scripts/extract_city_lights.swift
```

## 引用与说明

- 洋流：OSCAR surface currents，样例经 `cambecc/earth` 预处理。
- 风场：NCEP GFS 10m wind，样例经 `cambecc/earth` 预处理。
- 河流与湖泊：Made with Natural Earth。
- 昼夜纹理继续使用项目现有 `earth-2k.jpg` 与 `earth-night-2k.jpg`，详细来源见 `space-assets.md`。
