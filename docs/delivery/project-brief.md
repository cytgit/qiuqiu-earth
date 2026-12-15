# Project Brief

## Problem

4–6 岁儿童需要一个以可转动地球为入口、可亲子共用、无需识字也能探索生物、自然、自然历史和天文知识的轻量应用。

## Users and jobs

- 儿童：通过转动、点击、听语音和完成一个简单互动，发现地球上的知识。
- 家长：陪同操作、控制声音、查看内容来源并清除本地进度。

## Success signal

- 首次使用 30 秒内完成第一个知识点。
- 单次使用 5–8 分钟。
- 12 个知识点全部可用，离线可打开。
- 中端平板不低于 30fps。
- 不采集儿童个人信息。

## Scope

- 4–6 岁亲子共学，平板横屏。
- 3D 地球、首次引导、4 主题 × 3 知识点。
- 语音、字幕、单一小互动和发现印章。
- 天空模式、家长入口、PWA 离线。
- 2D 地图与无音频降级。

## Non-goals

- 自由输入、聊天机器人、开放式问答。
- 真实卫星、天气或洋流实时数据。
- 人类文明时间轴、账号、云同步、排名、商城。
- AR、完整 3D 场景、多语言、教师后台、AI 推荐。

## Constraints

- Platform: iPadOS Safari / Android Chrome，横屏平板优先。
- Data/privacy: 无账号、无埋点、仅本地保存发现状态。
- Security: 静态站点、HTTPS、CSP、无外部运行时字体和追踪脚本。
- Cost: 首版无后端和第三方付费服务。
- Deadline: 未指定；按可验证的首版范围交付。
- Deployment: 静态 PWA，后续部署到可访问 HTTPS 环境。

## Assumptions and unknowns

- Assumption: Natural Earth 公有领域数据可经 npm 包使用并进入项目。
- Assumption: 中文语音可在本机生成并随应用打包。
- Unknown: 最终部署域名和服务器目标。
- How it will be resolved: 完成本地构建和验证后，部署前确认目标环境。

## Risks

| Risk           | Impact | Likelihood | Mitigation                          | Owner      |
| -------------- | ------ | ---------- | ----------------------------------- | ---------- |
| 3D 性能不足    | 中     | 中         | 2D 降级、像素比上限、资源预算       | 实现者     |
| 内容失真       | 高     | 低         | 12 条内容人工审校和来源记录         | 内容负责人 |
| 素材授权不清   | 高     | 低         | 公有领域/自有 SVG/本机合成语音      | 实现者     |
| 儿童误操作     | 中     | 中         | 64px 热区、长按家长入口、无失败状态 | 实现者     |
| PWA 缓存旧版本 | 中     | 中         | 缓存版本与应用版本绑定              | 实现者     |

## Decision

- [x] Continue to landscape
- [ ] Need user clarification
- [ ] Stop
