from pathlib import Path
import subprocess
import tempfile

OUT = Path('public/audio')
OUT.mkdir(parents=True, exist_ok=True)
VOICE = 'Tingting'
RATE = '155'
BITRATE = '64000'

transcripts = {
    'african-elephant': '非洲象是陆地上最大的动物。它用长长的鼻子呼吸、闻味道，还能吸水喝。小象会跟着象群一起生活。',
    'giant-panda': '大熊猫住在中国四川、陕西和甘肃的竹林里。它最喜欢吃竹子，一天要吃很多很多。熊猫宝宝出生时粉粉的，很小。',
    'polar-bear': '北极熊生活在寒冷的北极。厚厚的毛和脂肪帮它保暖，宽大的脚掌帮它在冰上走路。它还是游泳高手。',
    'volcano': '火山是地球的一扇热窗户。地下很热的岩石变成岩浆，从火山口喷出来，就叫喷发。冷却后的岩浆会变成新的岩石。',
    'rainforest': '雨林里经常下雨，树长得又高又密。猴子、鸟和昆虫把树当成家。雨林还能帮地球保存水分，制造新鲜空气。',
    'ocean': '海洋覆盖了地球大部分表面。海水又咸又深，里面住着鱼、鲸、珊瑚和海草。海浪和洋流一直在搬动海水。',
    'dinosaur': '恐龙在很久很久以前生活在地球上。科学家通过化石了解它们。恐龙消失后，化石仍然藏在地下，像一本石头故事书。',
    'early-human': '很久以前，人类最早的祖先生活在非洲。他们会站起来走路，也会用石头做工具。大家住在一起，互相帮助。',
    'ancient-ocean-life': '地球上的生命最早出现在海洋里。那时的生命非常小，肉眼很难看见。它们慢慢改变了海洋和空气。',
    'moon': '月球是地球的邻居。它自己不会发光，我们看到的光来自太阳。月球绕着地球转，也会影响海水的潮汐。',
    'sun': '太阳是一颗会发光发热的恒星。它给地球带来白天和温暖。地球绕着太阳转，所以我们会看到日出和日落。',
    'earth-rotation': '地球会绕着自己的轴转圈，这叫自转。朝向太阳的一面是白天，背向太阳的一面是黑夜。地球还会一边自转，一边绕着太阳公转。',
}

with tempfile.TemporaryDirectory(dir='/private/tmp') as temp:
    temp_dir = Path(temp)
    for name, text in transcripts.items():
        aiff = temp_dir / f'{name}.aiff'
        output = OUT / f'{name}.m4a'
        subprocess.run(
            ['say', '-v', VOICE, '-r', RATE, '-o', str(aiff), text],
            check=True,
            timeout=45,
        )
        subprocess.run(
            ['afconvert', '-f', 'm4af', '-d', 'aac', '-b', BITRATE, str(aiff), str(output)],
            check=True,
            timeout=45,
        )
        print(output, output.stat().st_size)

