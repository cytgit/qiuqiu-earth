# HydroRIVERS 与 HydroLAKES 数据迁移验收

- 日期：2026-12-24
- 状态：本地验收通过，待用户验收
- 部署：未线上部署

## 数据来源

- 河流：HydroRIVERS v10 / HydroSHEDS，经公开 ArcGIS Feature Service 按目标河流走廊提取。
- 湖泊：HydroLAKES v10 / HydroSHEDS，经公开 ArcGIS Feature Service 提取并简化。
- 许可：HydroSHEDS；页面已显示 `HydroRIVERS / HydroLAKES · HydroSHEDS` 和许可链接。

## 派生数据

| 项目                  | 结果          |
| --------------------- | ------------- |
| 河流名称              | 30            |
| 河流路径              | 30 条连续主槽 |
| 河流源河段            | 24,490        |
| 河流采样点            | 9,798         |
| 湖泊                  | 24            |
| 湖泊多边形            | 24            |
| 湖泊采样点            | 7,542         |
| `science-layers.json` | 约 1.42MB     |

## 河流流向

- 流向通过 `NEXT_DOWN`/`main_riv` 拓扑关系确定，不依赖源几何折点顺序。
- 所有河流路径均写入 `flowDirection: "downstream"`。
- 上游到下游排序时如遇 HydroRIVERS 在湖体或拓扑处的断点，使用受目标廊道约束的空间桥接并记录 `flowBridgeCount`。
- 代表河流终点检查：
  - 尼罗河：由南向北进入地中海。
  - 亚马逊河：由西向东进入大西洋。
  - 长江：由西向东进入东海。
  - 墨累河：由东向西进入南澳大利亚海岸。

## 自动验证

- Prettier：通过
- TypeScript：通过
- Vitest：78 项通过
- 生产构建：通过
- Playwright：42 项通过
- 河湖点击、悬停、语音、snap 和国家优先级回归：通过
- 动画采样：60.7fps
- 浏览器错误：无

## 视觉验证

- 河流与湖泊单独图层截图通过。
- 全图层昼面与夜面截图通过，未发现异常断裂、错误逆行或水面遮挡国家交互。
- 截图先使用 `tesseract -l chi_sim+eng` OCR，再完成视觉检查。

## 限制

- HydroRIVERS/HydroLAKES 为静态派生数据，不是实时水文服务。
- 当前只保留 30 条代表河流和 24 个代表湖泊，不包含完整全球河网。
- 湖体造成的拓扑断点使用有限空间桥接；桥接次数已写入数据，后续可继续按流域人工复核。
- ArcGIS 公开镜像的可用性受网络和代理节点影响，运行时完全读取本地派生文件，不依赖这些服务。

## 回滚

回滚到提交 `e215e1a` 的 Natural Earth 河湖数据即可；无接口、数据库或用户进度迁移。
