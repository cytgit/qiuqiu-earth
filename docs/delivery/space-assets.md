# 宇宙场景本地素材说明

## 运行时素材

| 文件                                  | 用途                     | 生成方式                                                                          | 授权/来源                                                                                                   |
| ------------------------------------- | ------------------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `public/textures/earth-2k.jpg`        | 三维地球球面纹理         | `scripts/generate_earth_texture.mjs`，基于 Natural Earth 国界数据绘制             | Natural Earth 为公有领域；通过 `world-atlas` npm 包使用                                                     |
| `public/textures/moon-2k.jpg`         | 旧版程序化月球纹理       | `scripts/generate_moon_texture.py`，程序化生成月海、环形山和高光                  | 本项目原创程序化纹理；保留用于回滚                                                                          |
| `public/textures/moon-albedo-1k.jpg`  | 真实月球反照率纹理       | `scripts/fetch_moon_texture.py` 下载 Three.js 官方示例月面纹理                    | Three.js examples；来源：https://threejs.org/examples/textures/planets/moon_1024.jpg                        |
| `public/textures/earth-night-2k.jpg`  | 地球夜面与城市灯光       | `scripts/generate_earth_texture.mjs`，基于 Natural Earth 陆地数据和城市灯光簇生成 | Natural Earth 公有领域；城市灯光为本项目程序化生成                                                          |
| `public/textures/earth-day-2k.jpg`    | 宇宙场景真实地球白天地表 | `scripts/fetch_earth_textures.py` 下载 Three.js 官方示例地球纹理                  | Three.js examples；来源：https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg                 |
| `public/textures/earth-lights-2k.png` | 宇宙场景真实城市夜光     | `scripts/fetch_earth_textures.py` 下载 Three.js 官方示例地球纹理                  | Three.js examples；来源：https://threejs.org/examples/textures/planets/earth_lights_2048.png                |
| `public/textures/earth-clouds-2k.jpg` | 独立地球云层             | `scripts/fetch_earth_textures.py` 下载 2048×1024 地球云图                         | Solar System Scope，CC BY 4.0；来源：https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg |
| `public/textures/earth-normal-2k.jpg` | 山脉与地形法线           | `scripts/fetch_earth_textures.py` 下载 Three.js 官方示例地球纹理                  | Three.js examples；来源：https://threejs.org/examples/textures/planets/earth_normal_2048.jpg                |
| `public/textures/sun-2k.jpg`          | 太阳光球层结构与活动区   | `scripts/generate_sun_texture.py` 下载 2K 源纹理，缩至 1536×768 并移除元数据      | Solar System Scope，CC BY 4.0；原始纹理：https://www.solarsystemscope.com/textures/download/2k_sun.jpg      |
| 星空、银河带、太阳光晕                | Three.js 运行时生成      | 粒子、CSS 色彩与程序化 Canvas 光晕                                                | 本项目原创                                                                                                  |

## 参考来源

- Natural Earth: https://www.naturalearthdata.com/
- Solar System Scope textures: https://www.solarsystemscope.com/textures/
- Solar System Scope license: https://creativecommons.org/licenses/by/4.0/
- NASA Moon imagery and data: https://svs.gsfc.nasa.gov/4720
- NASA Earth: https://science.nasa.gov/earth/
- NASA media usage guidelines: https://www.nasa.gov/nasa-brand-center/images-and-media/

## 设计取舍

- 天体不是平面图片按钮，而是 Three.js 球体，在真实光照、自转和公转中呈现。
- 尺寸、距离和速度为了儿童观察进行了夸张处理，界面明确标注为演示比例。
- 星空使用程序化粒子，避免下载大尺寸银河照片造成离线包膨胀。
- 太阳纹理只提供光球层结构与明暗参考；色温、亮度归一、临边昏暗、黑子变化、日冕和耀斑由 Shader 实时计算，不是整张贴图直接贴到球体上。
- 地球蓝色厚壳已替换为 Fresnel 大气散射 Shader；地表、夜光、云层与法线分别采样，运行时仍全部来自本地文件。海洋镜面高光已按产品要求关闭并从宇宙场景素材中移除。
- 月球使用真实反照率纹理，Lommel-Seeliger 月壤反射、纹理梯度微地形和低强度地球反照由 Shader 实时计算。
- 所有资源本地打包，运行时不依赖外部图片服务。

## 代码级参考

- Solar Wanderer：https://github.com/hyqzz/Solar-Wanderer
- 参考文件：`src/scene/sun.js`（MIT）
- 采用并适配：全局平均亮度归一化、五阶临边昏暗、暖白黑体色、`r^-2.5` K 日冕和低频冕流。
- 本项目改动：儿童场景比例、局部耀斑、等离子日珥、暂停与减少动效、粒子数量和移动端性能预算。

## 太阳纹理校验

- 输出尺寸：1536×768
- 输出大小：约 373KB
- SHA-256：`277772490b5ae6456bb357f563e270f624d17d53c31e30088d3677e06a28a353`
- 复现命令：`python3 scripts/generate_sun_texture.py`
