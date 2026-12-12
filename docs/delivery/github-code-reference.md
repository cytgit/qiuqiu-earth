# GitHub 代码级参考记录

- 调研日期：2026-12-12
- 目的：补齐首版之后发现的交互与动画参考深度不足问题
- 原则：只复用许可证兼容的代码模式；GPL/AGPL 项目仅参考行为，不复制代码。

## 1. planets（MIT）

仓库：https://github.com/mariotristan/planets

实际拆解文件：

- `explore.js`
- `styles.css`
- `stickers.js`

采用的可转化模式：

| 参考点 | 来源表现 | 本项目转化 |
|---|---|---|
| 标签命中 | 文字 `label` 位于天体按钮内部，点击标签等同于点击按钮 | 地球热点改为 React 覆盖层，标签和圆形按钮同属一个按钮 |
| 触控尺寸 | 天体按钮最小 48px，带 `aria-label` | 地球热点保持至少 64px 触控区 |
| 持续动画 | 轨道使用 CSS `spin` 动画，天体反向旋转保证标签直立 | 星空轨道、天体漂浮、星星闪烁使用原生 CSS |
| 减少动效 | `prefers-reduced-motion` 下停止轨道和贴纸动画 | 全局 reduced-motion 降级 |
| 奖励反馈 | 完成任务弹出 sticker toast | 印章吸附、完成徽标、星点爆发和印章 toast |

## 2. react-globe.gl（MIT）

仓库：https://github.com/vasturiano/react-globe.gl

实际使用的运行能力：

- 3D 地球渲染、相机定位和旋转控制。
- `animateIn` 地球入场动画。
- 地理坐标到屏幕坐标转换，用于 React 热点覆盖层的逐帧定位。
- 2D 降级和热点数据仍保持独立于地球库。

## 3. GCompris（AGPLv3）

仓库：https://github.com/gcompris/GCompris-qt

- 参考 2–10 岁活动的大按钮、语音反馈和低失败压力设计。
- Qt/QML 技术栈与 AGPLv3 不适合直接嵌入当前 React PWA。
- 未复制任何代码。

## 4. Stellarium（GPL-2.0）

仓库：https://github.com/Stellarium/stellarium

- 参考沉浸式星空和天体视觉层级。
- GPL-2.0 + C++ 桌面程序不适合直接嵌入。
- 未复制任何代码。

## 5. 结论

- 地球底座直接采用 MIT 的 `react-globe.gl`。
- 低龄交互与动画直接参考 MIT 的 `planets` 代码模式。
- 受 GPL/AGPL 约束的项目仅作行为研究。
- 本次交互改造没有引入新运行时依赖，拖拽使用原生 Pointer Events 和无障碍点击替代。
