import type { KnowledgeSpot, Section } from './schema';
import { knowledgeSpotSchema } from './schema';

const rawKnowledgeSpots = [
  {
    id: 'african-elephant',
    section: 'earth',
    title: '非洲象',
    shortTitle: '大象',
    location: { lat: -2.33, lng: 34.83 },
    narration: {
      src: '/audio/african-elephant.m4a',
      transcript: '非洲象是陆地上最大的动物。它会用长鼻子吸水，再喷到背上，帮助身体降温。小象会跟着象群一起生活。',
      durationSeconds: 15,
    },
    question: '大象怎样用长鼻子给自己降温？',
    facts: ['非洲象生活在非洲草原和森林附近。', '长鼻子能闻味、吸水，还能卷起树枝。', '大象把水喷到背上，可以让自己凉快一些。'],
    scene: {
      kind: 'photo-diorama',
      background: { src: '/scenes/african-elephant.jpg', alt: '非洲象站在东非稀树草原的水潭边' },
      successBackground: { src: '/scenes/african-elephant-spray.jpg', alt: '非洲象站在水中，用鼻子把水喷到背上' },
      thumbnail: '/scenes/african-elephant.jpg',
    },
    interaction: {
      type: 'drag-to-target', prompt: '把清水拖到非洲象的长鼻子旁。', successText: '大象吸足水，把水喷到背上，慢慢凉快下来。', retryText: '把清水送到长鼻子旁，大象才能吸水。',
      object: { label: '清水', icon: 'water', shape: 'water', imageSrc: '/cutouts/elephant-water.webp' },
      target: { label: '大象的长鼻子旁', shape: 'water', x: 45, y: 48, width: 10, height: 18 },
    },
    stamp: { icon: 'paw', label: '大象脚印' },
    sources: [{ title: 'WWF: African elephant', url: 'https://www.worldwildlife.org/species/african-elephant' }], reviewStatus: 'approved',
  },
  {
    id: 'lion', section: 'earth', title: '狮子', shortTitle: '狮子', location: { lat: -2.33, lng: 34.83 },
    narration: { src: '/audio/lion.m4a', transcript: '狮子生活在非洲草原，也会在树荫下休息。母狮和幼狮会一起生活在狮群里，大家互相陪伴。', durationSeconds: 15 },
    question: '幼狮应该回到哪里？', facts: ['狮子是群居动物。', '母狮会照顾幼狮。', '狮群常在树荫下休息。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/lion.jpg', alt: '草原树荫下休息的狮子' }, thumbnail: '/scenes/lion.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把幼狮送回狮群。', successText: '幼狮回到狮群，母狮低头回应。', retryText: '把幼狮送到母狮身旁。', object: { label: '幼狮', icon: 'cub', shape: 'cub', imageSrc: '/cutouts/lion-cub.webp' }, target: { label: '母狮身旁', shape: 'cub', x: 57, y: 52, width: 11, height: 16 } },
    stamp: { icon: 'paw', label: '狮子脚印' }, sources: [{ title: 'WWF: African lion', url: 'https://www.worldwildlife.org/species/african-lion' }], reviewStatus: 'approved',
  },
  {
    id: 'giraffe', section: 'earth', title: '长颈鹿', shortTitle: '长颈鹿', location: { lat: -2.5, lng: 36.8 },
    narration: { src: '/audio/giraffe.m4a', transcript: '长颈鹿有很长的脖子，可以吃到高高的金合欢树叶。它的长舌头能卷住带刺的枝叶。', durationSeconds: 14 },
    question: '长颈鹿爱吃什么？', facts: ['长颈鹿生活在非洲稀树草原。', '长脖子帮助它吃到高处的树叶。', '金合欢是它常见的食物。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/giraffe.jpg', alt: '长颈鹿在稀树草原取食树叶' }, thumbnail: '/scenes/giraffe.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把金合欢枝叶送到长颈鹿头顶。', successText: '长颈鹿卷住枝叶，慢慢咀嚼。', retryText: '把枝叶送到长颈鹿嘴边。', object: { label: '金合欢枝叶', icon: 'leaf', shape: 'leaf', imageSrc: '/cutouts/giraffe-leaves.webp' }, target: { label: '长颈鹿头顶的树冠', shape: 'leaf', x: 22, y: 25, width: 16, height: 18 } },
    stamp: { icon: 'leaf', label: '长颈鹿叶子' }, sources: [{ title: 'WWF: Giraffe', url: 'https://www.worldwildlife.org/species/giraffe' }], reviewStatus: 'approved',
  },
  {
    id: 'giant-panda', section: 'earth', title: '大熊猫', shortTitle: '熊猫', location: { lat: 30.8, lng: 103.0 },
    narration: { src: '/audio/giant-panda.m4a', transcript: '大熊猫住在中国四川、陕西和甘肃的竹林里。它最喜欢吃竹子，一天要吃很多很多。熊猫宝宝出生时粉粉的，很小。', durationSeconds: 16 },
    question: '大熊猫最爱吃什么？', facts: ['大熊猫住在竹林茂密的山地里。', '竹子是它最重要的食物。', '熊猫宝宝刚出生时只有一小团那么大。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/giant-panda.jpg', alt: '大熊猫坐在竹林里' }, thumbnail: '/scenes/giant-panda.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把竹叶送到熊猫怀里。', successText: '熊猫抱住竹叶，吃得香极了。', retryText: '再试一次，把竹叶送给熊猫。', object: { label: '竹叶', icon: 'bamboo', shape: 'bamboo', imageSrc: '/cutouts/panda-bamboo.jpg' }, target: { label: '熊猫怀里的竹叶空位', shape: 'bamboo', x: 31, y: 66, width: 12, height: 24 } },
    stamp: { icon: 'bamboo', label: '熊猫竹叶' }, sources: [{ title: 'WWF: Giant panda', url: 'https://www.worldwildlife.org/species/giant-panda' }], reviewStatus: 'approved',
  },
  {
    id: 'bengal-tiger', section: 'earth', title: '孟加拉虎', shortTitle: '老虎', location: { lat: 23.5, lng: 80.0 },
    narration: { src: '/audio/bengal-tiger.m4a', transcript: '孟加拉虎身上的条纹像高高的草丛，能帮助它藏起来。它们喜欢有树木、草地和水源的地方。', durationSeconds: 14 },
    question: '老虎的条纹有什么用？', facts: ['老虎住在森林和草地附近。', '条纹帮助老虎隐藏身形。', '每只老虎的条纹都不一样。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/bengal-tiger.jpg', alt: '孟加拉虎走在高草和树林之间' }, thumbnail: '/scenes/bengal-tiger.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把高草拖到老虎前方的路径。', successText: '高草长起来，老虎走进草丛，条纹和周围融在一起。', retryText: '把高草放到老虎前方。', object: { label: '高草', icon: 'grass', shape: 'grass', imageSrc: '/cutouts/tiger-grass.jpg' }, target: { label: '老虎前方的路径', shape: 'grass', x: 63, y: 58, width: 16, height: 25 } },
    stamp: { icon: 'paw', label: '老虎条纹' }, sources: [{ title: 'WWF: Tiger', url: 'https://www.worldwildlife.org/species/tiger' }], reviewStatus: 'approved',
  },
  {
    id: 'orangutan', section: 'earth', title: '红毛猩猩', shortTitle: '红毛猩猩', location: { lat: 0.5, lng: 113.0 },
    narration: { src: '/audio/orangutan.m4a', transcript: '红毛猩猩住在东南亚的热带雨林里。它们用长长的手臂在树枝间移动，也喜欢吃果实。', durationSeconds: 14 },
    question: '红毛猩猩用什么在树上移动？', facts: ['红毛猩猩住在热带雨林。', '长手臂帮助它在树冠间移动。', '果实是它的重要食物。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/orangutan.jpg', alt: '红毛猩猩坐在热带雨林树冠中' }, thumbnail: '/scenes/orangutan.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把无花果送到红毛猩猩手边。', successText: '红毛猩猩拿到果实，树冠轻轻摇动。', retryText: '把果实送到红毛猩猩手边。', object: { label: '无花果', icon: 'fruit', shape: 'fruit', imageSrc: '/cutouts/orangutan-fruit.webp' }, target: { label: '红毛猩猩手边', shape: 'fruit', x: 53, y: 40, width: 9, height: 12 } },
    stamp: { icon: 'leaf', label: '雨林果实' }, sources: [{ title: 'WWF: Orangutan', url: 'https://www.worldwildlife.org/species/orangutan' }], reviewStatus: 'approved',
  },
  {
    id: 'kangaroo', section: 'earth', title: '袋鼠', shortTitle: '袋鼠', location: { lat: -25.0, lng: 134.0 },
    narration: { src: '/audio/kangaroo.m4a', transcript: '袋鼠妈妈肚子上有一个育儿袋。刚出生的袋鼠宝宝很小，会爬进育儿袋里吃奶、长大。', durationSeconds: 14 },
    question: '袋鼠宝宝住在哪里？', facts: ['袋鼠生活在澳大利亚。', '袋鼠妈妈有育儿袋。', '宝宝会在育儿袋里长大。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/kangaroo.jpg', alt: '袋鼠妈妈的育儿袋和袋鼠宝宝' }, thumbnail: '/scenes/kangaroo.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把袋鼠宝宝放进妈妈的育儿袋。', successText: '袋鼠宝宝钻进育儿袋，探出了小脑袋。', retryText: '把袋鼠宝宝送到育儿袋缺口。', object: { label: '袋鼠宝宝', icon: 'joey', shape: 'joey', imageSrc: '/cutouts/kangaroo-joey.webp' }, target: { label: '育儿袋缺口', shape: 'joey', x: 39, y: 67, width: 15, height: 20 } },
    stamp: { icon: 'paw', label: '袋鼠育儿袋' }, sources: [{ title: 'Australian Museum: Kangaroo', url: 'https://australian.museum/learn/animals/mammals/red-kangaroo/' }], reviewStatus: 'approved',
  },
  {
    id: 'koala', section: 'earth', title: '考拉', shortTitle: '考拉', location: { lat: -28.0, lng: 153.0 },
    narration: { src: '/audio/koala.m4a', transcript: '考拉住在澳大利亚的桉树林里。它大部分时间都在树上休息，最喜欢的食物是桉树叶。', durationSeconds: 14 },
    question: '考拉最爱吃什么？', facts: ['考拉生活在桉树林。', '它的大爪子帮助它抓住树枝。', '桉树叶是考拉的主要食物。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/koala.jpg', alt: '考拉坐在桉树枝上' }, thumbnail: '/scenes/koala.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把桉树叶送到考拉面前的树枝。', successText: '考拉闻了闻，慢慢吃起桉树叶。', retryText: '把桉树叶放到考拉面前。', object: { label: '桉树枝叶', icon: 'leaf', shape: 'leaf', imageSrc: '/cutouts/koala-leaves.jpg' }, target: { label: '考拉面前的树枝', shape: 'leaf', x: 67, y: 46, width: 13, height: 16 } },
    stamp: { icon: 'leaf', label: '桉树叶' }, sources: [{ title: 'Australian Museum: Koala', url: 'https://australian.museum/learn/animals/mammals/koala/' }], reviewStatus: 'approved',
  },
  {
    id: 'polar-bear', section: 'earth', title: '北极熊', shortTitle: '北极熊', location: { lat: 78.22, lng: 15.65 },
    narration: { src: '/audio/polar-bear.m4a', transcript: '北极熊生活在寒冷的北极。厚厚的毛和脂肪帮它保暖，宽大的脚掌帮它在冰上走路。它还是游泳高手。', durationSeconds: 15 },
    question: '北极熊靠什么在冰上走得更稳？', facts: ['北极熊住在北极海冰和海岸附近。', '厚毛和脂肪像一件保暖外套。', '宽大的脚掌帮助它在冰面上行走。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/polar-bear.jpg', alt: '北极熊站在北冰洋的浮冰附近' }, thumbnail: '/scenes/polar-bear.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把浮冰送到北极熊脚下。', successText: '北极熊稳稳站在浮冰上。', retryText: '再试一次，北极熊需要一块浮冰。', object: { label: '浮冰', icon: 'ice', shape: 'ice', imageSrc: '/cutouts/polar-ice.jpg' }, target: { label: '北极熊脚下', shape: 'ice', x: 55, y: 66, width: 15, height: 10 } },
    stamp: { icon: 'snowflake', label: '北极雪花' }, sources: [{ title: 'WWF: Polar bear', url: 'https://www.worldwildlife.org/species/polar-bear' }], reviewStatus: 'approved',
  },
  {
    id: 'emperor-penguin', section: 'earth', title: '帝企鹅', shortTitle: '帝企鹅', location: { lat: -75.0, lng: 0.0 },
    narration: { src: '/audio/emperor-penguin.m4a', transcript: '帝企鹅生活在南极。企鹅爸爸会把蛋放在脚背上，用肚子下面的暖皮盖住它，慢慢把蛋孵出来。', durationSeconds: 16 },
    question: '企鹅爸爸把蛋放在哪里？', facts: ['帝企鹅生活在南极冰原。', '企鹅爸爸负责孵蛋。', '脚背和腹部褶皱帮助企鹅蛋保暖。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/emperor-penguin.jpg', alt: '南极冰原上的帝企鹅群' }, thumbnail: '/scenes/emperor-penguin.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把企鹅蛋送到企鹅爸爸的脚背。', successText: '企鹅爸爸把蛋托上脚背，用腹部盖住。', retryText: '把蛋送到企鹅爸爸脚背。', object: { label: '企鹅蛋', icon: 'egg', shape: 'egg', imageSrc: '/cutouts/penguin-egg.webp' }, target: { label: '企鹅爸爸的脚背', shape: 'egg', x: 53, y: 71, width: 8, height: 12 } },
    stamp: { icon: 'snowflake', label: '帝企鹅蛋' }, sources: [{ title: 'Australian Antarctic Program: Emperor penguin', url: 'https://www.antarctica.gov.au/about-antarctica/animals/penguins/emperor-penguin/' }], reviewStatus: 'approved',
  },
  {
    id: 'jaguar', section: 'earth', title: '美洲豹', shortTitle: '美洲豹', location: { lat: -3.0, lng: -60.0 },
    narration: { src: '/audio/jaguar.m4a', transcript: '美洲豹住在美洲的雨林和湿地附近。它身上的斑纹帮助它藏在树影里，也很会游泳。', durationSeconds: 14 },
    question: '美洲豹为什么喜欢躲在树荫里？', facts: ['美洲豹生活在雨林和湿地附近。', '斑纹帮助它在树影中隐蔽。', '美洲豹是游泳高手。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/jaguar.jpg', alt: '美洲豹走在亚马孙河岸的树荫中' }, thumbnail: '/scenes/jaguar.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把带叶树枝拖到河岸空位。', successText: '树荫展开，美洲豹走进阴凉处。', retryText: '把树枝拖到美洲豹身边的河岸。', object: { label: '带叶树枝', icon: 'leaf', shape: 'leaf', imageSrc: '/cutouts/jaguar-branch.jpg' }, target: { label: '河岸树荫空位', shape: 'leaf', x: 73, y: 42, width: 15, height: 19 } },
    stamp: { icon: 'paw', label: '美洲豹斑纹' }, sources: [{ title: 'WWF: Jaguar', url: 'https://www.worldwildlife.org/species/jaguar' }], reviewStatus: 'approved',
  },
  {
    id: 'bald-eagle', section: 'earth', title: '白头海雕', shortTitle: '白头海雕', location: { lat: 38.0, lng: -98.0 },
    narration: { src: '/audio/bald-eagle.m4a', transcript: '白头海雕生活在北美洲的湖泊和河流附近。它有大大的巢，会从水面抓起鱼带回巢里。', durationSeconds: 14 },
    question: '白头海雕会从水里抓什么？', facts: ['白头海雕生活在北美水域附近。', '它会在高树上筑巢。', '鱼是它常见的食物。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/bald-eagle.jpg', alt: '白头海雕站在北美湖岸的高树上' }, thumbnail: '/scenes/bald-eagle.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把鱼送到巢里的空位。', successText: '白头海雕抓着小鱼回到巢里。', retryText: '把鱼送进巢里。', object: { label: '鱼', icon: 'fish', shape: 'fish', imageSrc: '/cutouts/eagle-fish.webp' }, target: { label: '巢里的空位', shape: 'fish', x: 57, y: 72, width: 12, height: 10 } },
    stamp: { icon: 'leaf', label: '海雕羽毛' }, sources: [{ title: 'Cornell Lab: Bald Eagle', url: 'https://www.allaboutbirds.org/guide/Bald_Eagle/' }], reviewStatus: 'approved',
  },
  {
    id: 'blue-whale', section: 'earth', title: '蓝鲸', shortTitle: '蓝鲸', location: { lat: -55.0, lng: -40.0 },
    narration: { src: '/audio/blue-whale.m4a', transcript: '蓝鲸是地球上很大的动物。它张开大嘴，吞进海水和小小的磷虾，再把海水过滤出去。', durationSeconds: 15 },
    question: '蓝鲸主要吃什么？', facts: ['蓝鲸生活在海洋中。', '它是地球上体型很大的动物。', '磷虾是蓝鲸的重要食物。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/blue-whale.jpg', alt: '蓝鲸在南大洋海面附近游动' }, thumbnail: '/scenes/blue-whale.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把磷虾群送到蓝鲸前方。', successText: '磷虾聚集起来，蓝鲸张口向前游去。', retryText: '把磷虾送到蓝鲸前方。', object: { label: '磷虾群', icon: 'krill', shape: 'krill', imageSrc: '/cutouts/blue-whale-krill.webp' }, target: { label: '蓝鲸前方水域', shape: 'krill', x: 43, y: 52, width: 14, height: 13 } },
    stamp: { icon: 'wave', label: '蓝鲸水花' }, sources: [{ title: 'WWF: Blue whale', url: 'https://www.worldwildlife.org/species/blue-whale' }], reviewStatus: 'approved',
  },
  {
    id: 'bottlenose-dolphin', section: 'earth', title: '宽吻海豚', shortTitle: '海豚', location: { lat: 25.0, lng: -70.0 },
    narration: { src: '/audio/bottlenose-dolphin.m4a', transcript: '宽吻海豚生活在温暖的海洋里，常常几只一起活动。它们用声音互相交流，也会追逐小鱼群。', durationSeconds: 15 },
    question: '海豚怎样找到鱼群？', facts: ['宽吻海豚常成群生活。', '它们用声音交流和定位。', '小鱼是海豚的食物。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/bottlenose-dolphin.jpg', alt: '宽吻海豚在大西洋近岸游动' }, thumbnail: '/scenes/bottlenose-dolphin.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把小鱼群送到海豚前方。', successText: '鱼群出现，海豚跃出水面。', retryText: '把小鱼送到海豚前方。', object: { label: '小鱼群', icon: 'fish', shape: 'fish', imageSrc: '/cutouts/dolphin-fish.webp' }, target: { label: '海豚前方水域', shape: 'fish', x: 48, y: 52, width: 13, height: 11 } },
    stamp: { icon: 'wave', label: '海豚浪花' }, sources: [{ title: 'NOAA: Common bottlenose dolphin', url: 'https://www.fisheries.noaa.gov/species/common-bottlenose-dolphin' }], reviewStatus: 'approved',
  },
  {
    id: 'whale-shark', section: 'earth', title: '鲸鲨', shortTitle: '鲸鲨', location: { lat: 15.0, lng: 115.0 },
    narration: { src: '/audio/whale-shark.m4a', transcript: '鲸鲨是身上有斑点的鲨鱼。它张开大嘴，过滤海水里的浮游生物和小鱼。虽然很大，但它主要吃很小的食物。', durationSeconds: 16 },
    question: '鲸鲨主要吃什么？', facts: ['鲸鲨生活在温暖海域。', '它依靠过滤海水获得食物。', '浮游生物和小鱼是它的食物。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/whale-shark.jpg', alt: '鲸鲨在印度洋的蓝色海水中游动' }, thumbnail: '/scenes/whale-shark.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把浮游生物送到鲸鲨口前。', successText: '浮游生物聚集，鲸鲨张口过滤海水。', retryText: '把浮游生物送到鲸鲨口前。', object: { label: '浮游生物', icon: 'plankton', shape: 'plankton', imageSrc: '/cutouts/whale-shark-plankton.webp' }, target: { label: '鲸鲨口前水域', shape: 'plankton', x: 45, y: 51, width: 13, height: 12 } },
    stamp: { icon: 'wave', label: '鲸鲨斑点' }, sources: [{ title: 'WWF: Whale shark', url: 'https://www.worldwildlife.org/species/whale-shark' }], reviewStatus: 'approved',
  },
  {
    id: 'green-sea-turtle', section: 'earth', title: '绿海龟', shortTitle: '绿海龟', location: { lat: 7.0, lng: 150.0 },
    narration: { src: '/audio/green-sea-turtle.m4a', transcript: '绿海龟生活在热带海洋里。绿海龟长大后主要吃海草，它们会在海草床附近慢慢地寻找食物。', durationSeconds: 15 },
    question: '绿海龟长大后会吃什么？', facts: ['绿海龟生活在热带海域。', '海草床是它重要的觅食地。', '海龟会游很远的距离。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/green-sea-turtle.jpg', alt: '绿海龟在热带海草床附近游动' }, thumbnail: '/scenes/green-sea-turtle.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把海草种到海龟前方的海床。', successText: '海草长出来，绿海龟慢慢取食。', retryText: '把海草送到海龟前方的海床。', object: { label: '海草', icon: 'seagrass', shape: 'grass', imageSrc: '/cutouts/turtle-seagrass.jpg' }, target: { label: '海龟前方的海床', shape: 'grass', x: 49, y: 70, width: 15, height: 18 } },
    stamp: { icon: 'wave', label: '海龟海草' }, sources: [{ title: 'WWF: Sea turtle', url: 'https://www.worldwildlife.org/species/sea-turtle' }], reviewStatus: 'approved',
  },
  {
    id: 'giant-pacific-octopus', section: 'earth', title: '北太平洋巨型章鱼', shortTitle: '巨型章鱼', location: { lat: 45.0, lng: -150.0 },
    narration: { src: '/audio/giant-pacific-octopus.m4a', transcript: '北太平洋巨型章鱼住在岩石和礁石附近。它喜欢钻进狭窄的洞穴里休息和躲藏，触手能帮助它探索四周。', durationSeconds: 16 },
    question: '章鱼喜欢躲在哪里？', facts: ['巨型章鱼生活在北太平洋。', '它常在岩礁缝隙中藏身。', '触手帮助它感知周围。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/giant-pacific-octopus.jpg', alt: '北太平洋巨型章鱼在岩礁旁游动' }, thumbnail: '/scenes/giant-pacific-octopus.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把礁石拖到章鱼身旁的空位。', successText: '礁石形成洞穴，章鱼藏了进去。', retryText: '把礁石拖到章鱼身旁。', object: { label: '礁石', icon: 'rock', shape: 'rock', imageSrc: '/cutouts/octopus-rock.webp' }, target: { label: '章鱼身旁的礁石空位', shape: 'rock', x: 57, y: 60, width: 17, height: 16 } },
    stamp: { icon: 'wave', label: '章鱼触手' }, sources: [{ title: 'Monterey Bay Aquarium: Giant Pacific octopus', url: 'https://www.montereybayaquarium.org/animals/animals-a-to-z/giant-pacific-octopus' }], reviewStatus: 'approved',
  },
  {
    id: 'clownfish', section: 'earth', title: '小丑鱼', shortTitle: '小丑鱼', location: { lat: 0.0, lng: 125.0 },
    narration: { src: '/audio/clownfish.m4a', transcript: '小丑鱼住在温暖的珊瑚礁里。它常常待在海葵旁边，海葵的触手保护它，小丑鱼也会帮海葵保持清洁。', durationSeconds: 15 },
    question: '小丑鱼和海葵是什么关系？', facts: ['小丑鱼生活在珊瑚礁。', '海葵的触手保护小丑鱼。', '它们互相帮助。'],
    scene: { kind: 'photo-diorama', background: { src: '/scenes/clownfish.jpg', alt: '小丑鱼在印太珊瑚礁的海葵附近游动' }, thumbnail: '/scenes/clownfish.jpg' },
    interaction: { type: 'drag-to-target', prompt: '把海葵送到小丑鱼身旁的空位。', successText: '海葵展开，小丑鱼钻了进去。', retryText: '把海葵放到小丑鱼身旁。', object: { label: '海葵', icon: 'anemone', shape: 'anemone', imageSrc: '/cutouts/clownfish-anemone.webp' }, target: { label: '珊瑚旁的海葵空位', shape: 'anemone', x: 50, y: 57, width: 16, height: 15 } },
    stamp: { icon: 'wave', label: '小丑鱼海葵' }, sources: [{ title: 'National Geographic: Clownfish', url: 'https://www.nationalgeographic.com/animals/fish/facts/clownfish' }], reviewStatus: 'approved',
  },
  {
    id: 'earth-rotation', section: 'earth', title: '地球自转', shortTitle: '地球自转', location: { lat: 23.4, lng: 0 },
    narration: { src: '/audio/earth-rotation.m4a', transcript: '地球会绕着自己的轴转圈，这叫自转。朝向太阳的一面是白天，背向太阳的一面是黑夜。地球还会一边自转，一边绕着太阳公转。', durationSeconds: 18 },
    question: '地球为什么会有一天天亮和天黑？', facts: ['地球绕着自己的轴转动，叫做自转。', '面向太阳的一面是白天，背向太阳的一面是黑夜。', '地球一边自转，一边绕着太阳公转。'],
    scene: { kind: 'earth-experiment' },
    interaction: { type: 'drag-to-target', prompt: '把旋转环放到地球的轴线上。', successText: '地球转起来啦，白天和黑夜轮流出现。', retryText: '再试一次，把旋转环放到地球的轴线上。', object: { label: '旋转环', icon: 'rotate', shape: 'ring' }, target: { label: '地球的轴', shape: 'ring' } },
    stamp: { icon: 'earth-day', label: '地球日夜' }, sources: [{ title: 'NASA: Earth', url: 'https://science.nasa.gov/earth/' }, { title: 'NASA: What causes day and night?', url: 'https://spaceplace.nasa.gov/what-is-day-and-night/en/' }], reviewStatus: 'approved',
  },
  {
    id: 'moon', section: 'sky', title: '月球', shortTitle: '月球', location: null,
    narration: { src: '/audio/moon.m4a', transcript: '月球是地球的邻居。它自己不会发光，我们看到的光来自太阳。月球绕着地球转，也会影响海水的潮汐。', durationSeconds: 16 },
    question: '月球的光来自哪里？', facts: ['月球是地球唯一的天然卫星。', '月球表面有许多环形山。', '月球绕着地球转动。'],
    scene: { kind: 'celestial' },
    interaction: { type: 'drag-to-target', prompt: '把月球拖进地月轨道缺口。', successText: '月球进入轨道，地月系统继续运行。', retryText: '再试一次，把月球放进轨道缺口。', object: { label: '月球', icon: 'moon', shape: 'moon', imageSrc: '/textures/moon-2k.jpg' }, target: { label: '地月轨道缺口', shape: 'moon' } },
    stamp: { icon: 'moon', label: '月亮印章' }, sources: [{ title: 'NASA: Moon', url: 'https://science.nasa.gov/moon/' }], reviewStatus: 'approved',
  },
  {
    id: 'sun', section: 'sky', title: '太阳', shortTitle: '太阳', location: null,
    narration: { src: '/audio/sun.m4a', transcript: '太阳是一颗会发光发热的恒星。它给地球带来白天和温暖。地球绕着太阳转，所以我们会看到日出和日落。', durationSeconds: 15 },
    question: '太阳给地球带来什么？', facts: ['太阳是一颗恒星。', '太阳给地球带来光和热。', '地球绕着太阳运行，形成昼夜变化。'],
    scene: { kind: 'celestial' },
    interaction: { type: 'drag-to-target', prompt: '把太阳放回系统中心。', successText: '太阳重新亮起，地球的白天和黑夜恢复。', retryText: '再试一次，把太阳放回中心缺口。', object: { label: '太阳', icon: 'sun', shape: 'sun', imageSrc: '/textures/sun-2k.jpg' }, target: { label: '太阳中心缺口', shape: 'sun' } },
    stamp: { icon: 'sun', label: '太阳印章' }, sources: [{ title: 'NASA: Sun', url: 'https://science.nasa.gov/sun/' }], reviewStatus: 'approved',
  },
] satisfies KnowledgeSpot[];

export function parseKnowledgeSpots(input: unknown): KnowledgeSpot[] {
  const parsed = knowledgeSpotSchema.array().parse(input);
  const ids = new Set<string>();
  for (const spot of parsed) {
    if (ids.has(spot.id)) throw new Error(`duplicate knowledge spot id: ${spot.id}`);
    ids.add(spot.id);
  }
  return parsed;
}

export const knowledgeSpots = parseKnowledgeSpots(rawKnowledgeSpots);
export const earthSpots = knowledgeSpots.filter((spot) => spot.section === 'earth');
export const skySpots = knowledgeSpots.filter((spot) => spot.section === 'sky');

export function getSpotById(id: string): KnowledgeSpot | undefined {
  return knowledgeSpots.find((spot) => spot.id === id);
}

export function isSection(value: string): value is Section {
  return value === 'earth' || value === 'sky';
}
