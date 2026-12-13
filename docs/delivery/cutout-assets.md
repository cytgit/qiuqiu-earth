# 摄影抠图素材

18 张动物卡均使用摄影物体作为拖拽源和同形缺口。透明 WebP 由 macOS Vision 前景蒙版生成，保留透明通道；高草、浮冰、海草和部分枝叶使用真实照片裁切后配合同形轮廓显示，裁切源均来自对应场景摄影。

| 知识点 | 物体文件 | 原始素材 | 作者 | 许可证 | 来源 |
|---|---|---|---|---|---|
| 非洲象 | `elephant-water.webp` | Splash 2 color | Pro2 | CC BY-SA 3.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Splash_2_color.jpg) |
| 狮子 | `lion-cub.webp` | Kalahari lion male cub 4 months | Charles J. Sharp | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Kalahari_lion_(Panthera_leo)_male_cub_4_months.jpg) |
| 长颈鹿 | `giraffe-leaves.webp` | Acacia baileyana 3, Canberra ACT | Thennicke | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Acacia_baileyana_3,_Canberra_ACT.JPG) |
| 大熊猫 | `panda-bamboo.jpg` | 从大熊猫竹林场景照片裁切竹叶 | MspreilsCN | CC BY 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Panda_eating_bamboo_in_Panda_Base.jpg) |
| 孟加拉虎 | `tiger-grass.jpg` | 从孟加拉虎场景照片重新裁切无黑边高草 | Robirob4433 | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Bengal_tiger_walking_in_tall_grass_in_Dalla_Community_Forest,_Bardia,_Nepal.png) |
| 红毛猩猩 | `orangutan-fruit.webp` | Fig (Ficus carica) fruit halved | Ivar Leidus | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Fig_(Ficus_carica)_fruit_halved.jpg) |
| 袋鼠 | `kangaroo-joey.webp` | Portrait: Joey kangaroo in mother's pouch（手工羽化蒙版） | Andrea.Messina93 | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Portrait._Joey_kangaroo_in_his_moter%27s_pouch._Warrumbungle_National_Park,_New_South_Wales.jpg) |
| 考拉 | `koala-leaves.jpg` | 从考拉桉树林场景照片裁切枝叶 | KobiWiki | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Koala_in_eucalyptus.jpg) |
| 北极熊 | `polar-ice.jpg` | 从北极熊场景照片裁切浮冰 | Alphonso Braggs, US Navy | Public domain | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Polar_bears_near_north_pole.jpg) |
| 帝企鹅 | `penguin-egg.webp` | Aptenodytes forsteri MHNT | Didier Descouens | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Aptenodytes_forsteri_MHNT.jpg) |
| 美洲豹 | `jaguar-branch.jpg` | 从美洲豹河岸场景照片裁切带叶树枝 | Charles J. Sharp | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Jaguar_(Panthera_onca_palustris)_female_Piquiri_River_2.JPG) |
| 白头海雕 | `eagle-fish.webp` | Gold fish1 | לינה אבוגוש | CC BY-SA 3.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gold_fish1.jpg) |
| 蓝鲸 | `blue-whale-krill.webp` | Antarctic krill (Euphausia superba) | Uwe Kils | CC BY-SA 3.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Antarctic_krill_(Euphausia_superba).jpg) |
| 宽吻海豚 | `dolphin-fish.webp` | School of striped grunters at Aliwal Shoal | Derek Keats | CC BY 2.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:A_school_of_striped_grunters_(Pomadasys_striatus)_at_Aliwal_Shoal,_South_Africa_(36204828020).jpg) |
| 鲸鲨 | `whale-shark-plankton.webp` | Copepods of different species | Andrei Savitsky | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:%D0%92%D0%B5%D1%81%D0%BB%D0%BE%D0%BD%D0%BE%D0%B3%D0%B8%D0%B5_%D1%80%D0%B0%D0%BA%D0%BE%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D0%BD%D1%8B%D0%B5_%D1%80%D0%B0%D0%B7%D0%BD%D1%8B%D1%85_%D0%B2%D0%B8%D0%B4%D0%BE%D0%B2.jpg) |
| 绿海龟 | `turtle-seagrass.jpg` | Posidonia oceanica | Frédéric Ducarme | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Posidonia_oceanica_(L).jpg) |
| 北太平洋巨型章鱼 | `octopus-rock.webp` | Balanced Rock | EvanS | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Balanced_Rock.jpg) |
| 小丑鱼 | `clownfish-anemone.webp` | Sea anemone Baja California | Tomascastelazo | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Sea_anemone_baja_california.jpg) |

## 技术说明

- `scripts/remove_background.swift` 使用 macOS Vision `VNGenerateForegroundInstanceMaskRequest` 生成前景蒙版。
- `scripts/fetch_cutout_assets.py` 负责检索、下载、抠图和记录来源。
- 透明 WebP 直接作为物体和暗色同形缺口使用；照片裁切物体通过相同的 CSS 轮廓蒙版显示。
- 拼图完成且没有独立完成图的场景会保留全彩物体作为场景补片，拖拽副本和暗色缺口同时消失。
- 运行时全部使用本地资源，不依赖外部图片服务。
- 本轮摄影抠图增强提交：`43e7827`。
