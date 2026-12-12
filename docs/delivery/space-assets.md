# 宇宙场景本地素材说明

## 运行时素材

| 文件 | 用途 | 生成方式 | 授权/来源 |
|---|---|---|---|
| `public/textures/earth-2k.jpg` | 三维地球球面纹理 | `scripts/generate_earth_texture.mjs`，基于 Natural Earth 国界数据绘制 | Natural Earth 为公有领域；通过 `world-atlas` npm 包使用 |
| `public/textures/moon-2k.jpg` | 三维月球球面纹理 | `scripts/generate_moon_texture.py`，程序化生成月海、环形山和高光 | 本项目原创程序化纹理；月面视觉参考 NASA LRO/SVS 公有领域资料 |
| `public/textures/earth-night-2k.jpg` | 地球夜面与城市灯光 | `scripts/generate_earth_texture.mjs`，基于 Natural Earth 陆地数据和城市灯光簇生成 | Natural Earth 公有领域；城市灯光为本项目程序化生成 |
| `public/textures/sun-1k.jpg` | 太阳颗粒表面 | `scripts/generate_sun_texture.py`，程序化生成颗粒、等离子丝和太阳黑子 | 本项目原创程序化纹理 |
| 星空、银河带、太阳光晕 | Three.js 运行时生成 | 粒子、CSS 色彩与程序化 Canvas 光晕 | 本项目原创 |

## 参考来源

- Natural Earth: https://www.naturalearthdata.com/
- NASA Moon imagery and data: https://svs.gsfc.nasa.gov/4720
- NASA Earth: https://science.nasa.gov/earth/
- NASA media usage guidelines: https://www.nasa.gov/nasa-brand-center/images-and-media/

## 设计取舍

- 天体不是平面图片按钮，而是 Three.js 球体，在真实光照、自转和公转中呈现。
- 尺寸、距离和速度为了儿童观察进行了夸张处理，界面明确标注为演示比例。
- 星空使用程序化粒子，避免下载大尺寸银河照片造成离线包膨胀。
- 所有资源本地打包，运行时不依赖外部图片服务。
