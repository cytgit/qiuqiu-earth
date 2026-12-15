# Repository Selection

## Decision context

- Problem: 需要可转动 3D 地球和低龄儿童知识探索体验。
- Required capability: 地球旋转/缩放、热点定位、静态 PWA、轻量交付。
- Must-have constraints: MIT/Apache 等宽松许可、可在平板浏览器运行、无在线地图强依赖。
- Search date: 2026-12-12
- Search method: GitHub API 与 raw README 的 Python 只读请求。
- GitHub access method and fallback: 公共 HTTPS 元数据；API 限额后使用 raw README 和已获取的搜索元数据。

## Candidates

| Candidate                    | License    | Latest activity | Deployment burden | Reusable capability    | Security notes              | Fit  |
| ---------------------------- | ---------- | --------------- | ----------------- | ---------------------- | --------------------------- | ---- |
| react-globe.gl / three-globe | MIT        | 2026 年持续更新 | 低                | 3D 地球、热点、图层    | 纯前端 WebGL 依赖           | 最高 |
| CesiumJS                     | Apache-2.0 | 2026-12 活跃    | 高                | 专业 3D 地球与地理数据 | 体量大、系统复杂            | 中   |
| GCompris                     | AGPLv3     | 2026-12 活跃    | 中                | 2–10 岁活动设计        | AGPL 传染性，不适合直接嵌入 | 参考 |
| Kolibri                      | MIT        | 2026-12 活跃    | 高                | 离线学习平台           | 平台能力超出首版            | 参考 |
| Stellarium                   | GPL-2.0    | 2026-12 活跃    | 高                | 天文可视化体验         | GPL、桌面 C++               | 参考 |
| cambecc/earth                | MIT        | 2022 年后少更新 | 中                | 地球数据可视化         | 维护较旧                    | 参考 |
| 儿童太阳系 PWA               | MIT        | 2026 活跃       | 低                | 低龄内容卡、语音、贴纸 | 项目体量小                  | 参考 |

## Scores

| Candidate                    | License | Maintenance | Security | Deployment | Reuse | Quality | Fit | Total |
| ---------------------------- | ------: | ----------: | -------: | ---------: | ----: | ------: | --: | ----: |
| react-globe.gl / three-globe |       5 |           5 |        4 |          5 |     5 |       4 |   5 |    33 |
| CesiumJS                     |       5 |           5 |        4 |          2 |     3 |       5 |   3 |    27 |
| GCompris                     |       2 |           5 |        4 |          3 |     2 |       5 |   3 |    24 |
| Kolibri                      |       5 |           5 |        4 |          2 |     2 |       5 |   2 |    25 |
| Stellarium                   |       2 |           5 |        4 |          1 |     2 |       5 |   2 |    21 |
| cambecc/earth                |       5 |           2 |        3 |          4 |     3 |       4 |   3 |    24 |
| 儿童太阳系 PWA               |       5 |           3 |        3 |          5 |     4 |       3 |   4 |    27 |

## Recommendation

- Decision: Build on react-globe.gl / three-globe
- Why: 许可宽松、接入轻、满足旋转/缩放/热点定位，且不引入 Cesium 的系统复杂度。
- Rejected alternatives: CesiumJS 首版过重；GCompris/Stellarium 许可和技术栈不适合嵌入；Kolibri 是平台而非儿童前端。
- Integration boundary: 地球只负责渲染和交互，内容、状态、语音和进度保持独立模块。
- Exit path: 若 WebGL 或依赖不可用，降级到 2D 地图；内容模型不依赖地球库。
- Approval needed: 已在设计文档评审中确认。

## Verification

- [x] License reviewed
- [x] Maintenance reviewed
- [x] Security reviewed
- [x] Deployment reviewed
- [x] Reusable scope confirmed
- [x] User confirmed build-vs-buy decision
