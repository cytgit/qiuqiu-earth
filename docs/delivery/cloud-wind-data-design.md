# GFS 风场统一快照设计

- 状态：已实现
- 日期：2026-12-16
- 范围：用同一份 Open-Meteo GFS 快照保存 `10m + 850/700/500 hPa` 风场
- 非范围：实时云图序列、逐层体积云、预报数据自动刷新

## 目标

- 风场粒子与云层运动场共享同一个 GFS 模型时刻，避免风场粒子停留在旧样例日期。
- 一次请求同时保存 `10m` 地表风和 `850/700/500 hPa` 三个高空层。
- 风场移动粒子使用 `10m` 网格；云层继续使用代表中层云运动的 `700hPa` 网格。
- 运行时只读取本地快照，完全离线，不请求 Open-Meteo。
- 在界面保留数据时间、许可和 Open-Meteo 署名。

## 数据来源

- 模型：NOAA GFS `gfs_global`。
- API：Open-Meteo Forecast API。
- 数据许可：CC BY 4.0。
- 署名：`Weather data by Open-Meteo.com`。
- 许可地址：<https://open-meteo.com/en/licence>
- 当前快照时间：`2026-12-16T10:00`。

## 网格

- 全球范围，10° 教学分辨率。
- 经度：`-180° → 170°`，`36` 列。
- 纬度：`85° → -85°`，`18` 行。
- 每层 `648` 个点。
- `scale = 100`，即整数 `100` 表示 `1.00 m/s`。
- 风向由气象“来向”转换为运动 `U/V`：
  - `u = -speed × sin(direction)`
  - `v = -speed × cos(direction)`

## 文件结构

`public/earth/gfs-wind-snapshot.json`：

```json
{
  "version": 1,
  "model": "gfs_global",
  "sampleDate": "2026-12-16T10:00",
  "source": "NOAA GFS pressure-level wind via Open-Meteo",
  "license": "CC BY 4.0",
  "licenseUrl": "https://open-meteo.com/en/licence",
  "attribution": "Weather data by Open-Meteo.com",
  "attributionUrl": "https://open-meteo.com/",
  "surface10m": {
    "heightMeters": 10,
    "grid": {}
  },
  "levels": [
    { "levelHpa": 850, "grid": {} },
    { "levelHpa": 700, "grid": {} },
    { "levelHpa": 500, "grid": {} }
  ]
}
```

## 运行时接线

- `EarthScienceData.windSource` 保存统一快照。
- 风场移动粒子读取 `windSource.surface10m.grid`。
- 云层 Shader 读取 `windSource.levels` 中 `700hPa` 网格。
- 风场粒子和云层的场景时间属性都读取 `windSource.sampleDate`。
- `science-layers.json` 中的 154 条旧风场流线仅作为低对比背景保留，不再作为粒子运动数据。
- 状态区明确区分“洋流与背景流线教学数据”和“同快照风场粒子”。

## 体积与校验

- `gfs-wind-snapshot.json`：`23,945 bytes`。
- SHA-256：`c5bcd2f8457ea95284fd290003926ead7f81e5057e67ef9d65771ac5b01b3512`。
- 首点数据：
  - `surface10m`：U=`-282`、V=`-699`
  - `850hPa`：U=`-1046`、V=`-653`
  - `700hPa`：U=`-1018`、V=`-311`
  - `500hPa`：U=`-1266`、V=`-269`

## 科学边界

- 统一的是风场快照时间；云量内容来自 NASA GIBS 三日观测合成，两者时间相近但不代表逐像素同一观测时刻。
- `10m` 与 `700hPa` 代表不同高度，分别用于地表风粒子和中层云运动，是刻意保留的高度差异。
- 10° 网格适合大尺度环流和云带运动，不提供小尺度湍流。
- 演示仍采用 `1` 秒真实时间对应 `3` 小时模拟时间，属于教学加速。

## 风险与回退

| 风险                         | 影响               | 缓解                                                 |
| ---------------------------- | ------------------ | ---------------------------------------------------- |
| 10° 分辨率较粗               | 小尺度运动不足     | 用于大尺度教学可视化，不做精确预报声明               |
| 云量合成与风场时刻仍不同     | 科学解释容易误解   | 界面同时标注 NASA 观测日期和 GFS 快照时间            |
| API 临时不可用               | 无法重新生成       | 已提交本地快照；脚本带超时和重试                     |
| 旧 2014 背景流线与新粒子混用 | 来源边界不清晰     | 状态区区分背景流线与同快照粒子，粒子数据只读统一快照 |
| 署名缺失                     | CC BY 4.0 合规风险 | JSON 元信息、界面链接和第三方声明同时保留            |

回退方式：把风场粒子与云层纹理切回上一版本数据契约，保留现有静态云图；删除统一快照文件和生成脚本即可完成数据层回退。

## 下一步

1. 增加 NASA 云量数据的每日或每小时自动刷新，而不是当前的手动离线快照。
2. 评估与风场同一时刻的卫星云图序列和逐小时云层变化。
3. 评估 `850/500hPa` 分层云视差。
4. 更高分辨率的区域风场只在明确性能预算和离线体积目标后引入。
