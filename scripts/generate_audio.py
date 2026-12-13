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
    'lion': '狮子生活在非洲草原，也会在树荫下休息。母狮和幼狮会一起生活在狮群里，大家互相陪伴。',
    'giraffe': '长颈鹿有很长的脖子，可以吃到高高的金合欢树叶。它的长舌头能卷住带刺的枝叶。',
    'bengal-tiger': '孟加拉虎身上的条纹像高高的草丛，能帮助它藏起来。它们喜欢有树木、草地和水源的地方。',
    'orangutan': '红毛猩猩住在东南亚的热带雨林里。它们用长长的手臂在树枝间移动，也喜欢吃果实。',
    'kangaroo': '袋鼠妈妈肚子上有一个育儿袋。刚出生的袋鼠宝宝很小，会爬进育儿袋里吃奶、长大。',
    'koala': '考拉住在澳大利亚的桉树林里。它大部分时间都在树上休息，最喜欢的食物是桉树叶。',
    'emperor-penguin': '帝企鹅生活在南极。企鹅爸爸会把蛋放在脚背上，用肚子下面的暖皮盖住它，慢慢把蛋孵出来。',
    'jaguar': '美洲豹住在美洲的雨林和湿地附近。它身上的斑纹帮助它藏在树影里，也很会游泳。',
    'bald-eagle': '白头海雕生活在北美洲的湖泊和河流附近。它有大大的巢，会从水面抓起鱼带回巢里。',
    'blue-whale': '蓝鲸是地球上很大的动物。它张开大嘴，吞进海水和小小的磷虾，再把海水过滤出去。',
    'bottlenose-dolphin': '宽吻海豚生活在温暖的海洋里，常常几只一起活动。它们用声音互相交流，也会追逐小鱼群。',
    'whale-shark': '鲸鲨是身上有斑点的鲨鱼。它张开大嘴，过滤海水里的浮游生物和小鱼。虽然很大，但它主要吃很小的食物。',
    'green-sea-turtle': '绿海龟生活在热带海洋里。绿海龟长大后主要吃海草，它们会在海草床附近慢慢地寻找食物。',
    'giant-pacific-octopus': '北太平洋巨型章鱼住在岩石和礁石附近。它喜欢钻进狭窄的洞穴里休息和躲藏，触手能帮助它探索四周。',
    'clownfish': '小丑鱼住在温暖的珊瑚礁里。它常常待在海葵旁边，海葵的触手保护它，小丑鱼也会帮海葵保持清洁。',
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

