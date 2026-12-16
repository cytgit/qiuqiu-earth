# 云层高度风场数据设计

- 状态：已实现
- 日期：2026-12-16
- 范围：保存云层高度风场数据
- 非范围：本轮不驱动云图、不改变风场粒子

## 目标

- 增加云层高度风场，避免直接用 10m 地表风吹云。
- 同时保存 `850/700/500 hPa` 三层风场。
- 使用统一 `U/V` 网格 Schema，为下一步云层驱动复用同一双线性采样器。
- 保持完全离线运行，运行时不请求 Open-Meteo。

## 数据来源

- 模型：NOAA GFS `gfs_global`。
- API：Open-Meteo Forecast API。
- API 数据许可：CC BY 4.0。
- 署名：`Weather data by Open-Meteo.com`。
- 许可地址：<https://open-meteo.com/en/licence>
- 采样时间：`2026-12-16T09:15`（15 分钟时间片）。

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

`public/earth/cloud-wind.json`：

```json
{
  "version": 1,
  "model": "gfs_global",
  "sampleDate": "2026-12-16T09:15",
  "source": "NOAA GFS pressure-level wind via Open-Meteo",
  "license": "CC BY 4.0",
  "licenseUrl": "https://open-meteo.com/en/licence",
  "attribution": "Weather data by Open-Meteo.com",
  "attributionUrl": "https://open-meteo.com/",
  "levels": [
    { "levelHpa": 850, "grid": {} },
    { "levelHpa": 700, "grid": {} },
    { "levelHpa": 500, "grid": {} }
  ]
}
```

## 体积

- `cloud-wind.json`：`18,102 bytes`。
- PWA 预缓存增加约 17.7KiB。

## 风险与回退

| 风险                       | 影响               | 缓解                                                 |
| -------------------------- | ------------------ | ---------------------------------------------------- |
| 10° 分辨率较粗             | 小尺度云运动不足   | 用于大尺度云带驱动，不做云图内容真实性声明           |
| 当前快照与静态云图时间不同 | 科学时间不一致     | 明示快照时间；后续接同时间云图序列                   |
| API 临时不可用             | 无法重新生成       | 已提交本地快照；脚本带超时和重试                     |
| 署名缺失                   | CC BY 4.0 合规风险 | 数据元信息和文档记录署名；接入展示时必须在界面加链接 |

回退方式：删除 `cloud-wind.json`、生成脚本和类型测试；不会影响现有风场与云层。

## 下一步

1. 已使用 700hPa 驱动云层纹理；850/500hPa 保留给后续分层云。
2. 保持云图生命周期和风场粒子共用采样器。
3. 在云层展示位置增加 Open-Meteo 署名链接。
4. 后续再接入同时间云图序列。
