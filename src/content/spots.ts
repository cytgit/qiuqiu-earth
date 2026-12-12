import type { KnowledgeSpot, Theme } from './schema';
import { knowledgeSpotSchema, themeOrder } from './schema';

const rawKnowledgeSpots = [
  {
    id: 'african-elephant',
    theme: 'life',
    title: '非洲象',
    shortTitle: '大象',
    location: { lat: -2.33, lng: 34.83 },
    illustration: { src: '/artwork/african-elephant.svg', alt: '一头在草原上扇着大耳朵的非洲象' },
    narration: {
      src: '/audio/african-elephant.m4a',
      transcript:
        '非洲象是陆地上最大的动物。它用长长的鼻子呼吸、闻味道，还能吸水喝。小象会跟着象群一起生活。',
      durationSeconds: 15,
    },
    question: '大象的大耳朵，能帮它做什么呢？',
    facts: [
      '非洲象生活在非洲草原和森林附近。',
      '长鼻子能闻味、吸水，还能卷起树枝。',
      '大耳朵像两把扇子，帮助身体散热。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把清水送到大象的长鼻子旁。',
      successText: '大象喝到水啦，长鼻子把水吸了起来。',
      retryText: '再试一次，把清水送到大象身边。',
      object: {
        label: '清水',
        icon: 'water',
      },
      target: {
        label: '大象的长鼻子',
      },
    },
    stamp: { icon: 'paw', label: '大象脚印' },
    sources: [
      { title: 'WWF: African elephant', url: 'https://www.worldwildlife.org/species/african-elephant' },
    ],
    reviewStatus: 'approved',
  },
  {
    id: 'giant-panda',
    theme: 'life',
    title: '大熊猫',
    shortTitle: '熊猫',
    location: { lat: 30.8, lng: 103.0 },
    illustration: { src: '/artwork/giant-panda.svg', alt: '一只坐在竹林里抱着竹子的熊猫' },
    narration: {
      src: '/audio/giant-panda.m4a',
      transcript:
        '大熊猫住在中国四川、陕西和甘肃的竹林里。它最喜欢吃竹子，一天要吃很多很多。熊猫宝宝出生时粉粉的，很小。',
      durationSeconds: 16,
    },
    question: '大熊猫最爱吃什么？',
    facts: [
      '大熊猫住在竹林茂密的山地里。',
      '竹子是它最重要的食物。',
      '熊猫宝宝刚出生时只有一小团那么大。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把竹子送到熊猫怀里。',
      successText: '熊猫抱住竹子，吃得香极了。',
      retryText: '再试一次，把竹子送给熊猫。',
      object: {
        label: '竹子',
        icon: 'bamboo',
      },
      target: {
        label: '熊猫的怀里',
      },
    },
    stamp: { icon: 'bamboo', label: '熊猫竹叶' },
    sources: [
      { title: 'WWF: Giant panda', url: 'https://www.worldwildlife.org/species/giant-panda' },
    ],
    reviewStatus: 'approved',
  },
  {
    id: 'polar-bear',
    theme: 'life',
    title: '北极熊',
    shortTitle: '北极熊',
    location: { lat: 78.22, lng: 15.65 },
    illustration: { src: '/artwork/polar-bear.svg', alt: '一只站在浮冰上的北极熊' },
    narration: {
      src: '/audio/polar-bear.m4a',
      transcript:
        '北极熊生活在寒冷的北极。厚厚的毛和脂肪帮它保暖，宽大的脚掌帮它在冰上走路。它还是游泳高手。',
      durationSeconds: 15,
    },
    question: '北极熊靠什么在冰上走得更稳？',
    facts: [
      '北极熊住在北极海冰和海岸附近。',
      '厚毛和脂肪像一件保暖外套。',
      '宽大的脚掌帮助它在冰面上行走。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把浮冰送到北极熊脚下。',
      successText: '北极熊稳稳站在浮冰上。',
      retryText: '再试一次，北极熊需要一块浮冰。',
      object: {
        label: '浮冰',
        icon: 'ice',
      },
      target: {
        label: '北极熊脚下',
      },
    },
    stamp: { icon: 'snowflake', label: '北极雪花' },
    sources: [
      { title: 'WWF: Polar bear', url: 'https://www.worldwildlife.org/species/polar-bear' },
    ],
    reviewStatus: 'approved',
  },
  {
    id: 'volcano',
    theme: 'earth-science',
    title: '火山',
    shortTitle: '火山',
    location: { lat: 63.42, lng: -19.0 },
    illustration: { src: '/artwork/volcano.svg', alt: '一座冒出温暖岩浆的火山' },
    narration: {
      src: '/audio/volcano.m4a',
      transcript:
        '火山是地球的一扇热窗户。地下很热的岩石变成岩浆，从火山口喷出来，就叫喷发。冷却后的岩浆会变成新的岩石。',
      durationSeconds: 17,
    },
    question: '火山喷出来的热热岩石叫什么？',
    facts: [
      '地球深处非常热。',
      '岩浆从火山口喷出，冷却后变成岩石。',
      '火山灰和岩石慢慢堆积，会改变大地。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把热热的岩浆送回火山口。',
      successText: '岩浆冲上天空，火山口亮了起来。',
      retryText: '再试一次，把岩浆送回火山口。',
      object: {
        label: '岩浆',
        icon: 'magma',
      },
      target: {
        label: '火山口',
      },
    },
    stamp: { icon: 'volcano', label: '火山印记' },
    sources: [
      { title: 'USGS: About volcanoes', url: 'https://www.usgs.gov/programs/VHP/about-volcanoes' },
    ],
    reviewStatus: 'approved',
  },
  {
    id: 'rainforest',
    theme: 'earth-science',
    title: '雨林',
    shortTitle: '雨林',
    location: { lat: -3.4, lng: -62.2 },
    illustration: { src: '/artwork/rainforest.svg', alt: '层层树叶和雨滴组成的绿色雨林' },
    narration: {
      src: '/audio/rainforest.m4a',
      transcript:
        '雨林里经常下雨，树长得又高又密。猴子、鸟和昆虫把树当成家。雨林还能帮地球保存水分，制造新鲜空气。',
      durationSeconds: 16,
    },
    question: '雨林里为什么有这么多植物？',
    facts: [
      '雨林温暖、潮湿，雨水很多。',
      '高大的树木为动物提供食物和住所。',
      '雨林还帮助地球保存水分。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把雨云送到雨林上方。',
      successText: '雨水落下来，雨林变得更绿了。',
      retryText: '再试一次，雨林需要一场雨。',
      object: {
        label: '雨云',
        icon: 'rain',
      },
      target: {
        label: '雨林上方',
      },
    },
    stamp: { icon: 'leaf', label: '雨林叶子' },
    sources: [
      {
        title: 'NASA Earth Observatory: Tropical rainforest',
        url: 'https://earthobservatory.nasa.gov/biome/biotropical.php',
      },
    ],
    reviewStatus: 'approved',
  },
  {
    id: 'ocean',
    theme: 'earth-science',
    title: '海洋',
    shortTitle: '海洋',
    location: { lat: -18.29, lng: 147.7 },
    illustration: { src: '/artwork/ocean.svg', alt: '蓝色海浪下有一群小鱼和珊瑚' },
    narration: {
      src: '/audio/ocean.m4a',
      transcript:
        '海洋覆盖了地球大部分表面。海水又咸又深，里面住着鱼、鲸、珊瑚和海草。海浪和洋流一直在搬动海水。',
      durationSeconds: 16,
    },
    question: '海水是什么味道？',
    facts: [
      '海洋覆盖了地球表面的大部分。',
      '海洋里有很多不同的动植物。',
      '海浪和洋流让海水不停地移动。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把小鱼送回大海里。',
      successText: '小鱼摆摆尾巴，回到海洋的家。',
      retryText: '再试一次，小鱼住在海里。',
      object: {
        label: '小鱼',
        icon: 'fish',
      },
      target: {
        label: '海洋里',
      },
    },
    stamp: { icon: 'wave', label: '海浪印章' },
    sources: [
      { title: 'NOAA: Ocean', url: 'https://www.noaa.gov/education/resource-collections/ocean-coasts/ocean' },
    ],
    reviewStatus: 'approved',
  },
  {
    id: 'dinosaur',
    theme: 'natural-history',
    title: '恐龙',
    shortTitle: '恐龙',
    location: { lat: 47.5, lng: -105.5 },
    illustration: { src: '/artwork/dinosaur.svg', alt: '一具埋在土层里的恐龙骨架化石' },
    narration: {
      src: '/audio/dinosaur.m4a',
      transcript:
        '恐龙在很久很久以前生活在地球上。科学家通过化石了解它们。恐龙消失后，化石仍然藏在地下，像一本石头故事书。',
      durationSeconds: 17,
    },
    question: '科学家靠什么了解恐龙？',
    facts: [
      '恐龙生活的年代比人类早很多很多。',
      '化石保存了恐龙骨骼的痕迹。',
      '科学家比较化石，拼出恐龙的样子。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '用小刷子清理恐龙化石。',
      successText: '化石露出来了，这是来自远古的线索！',
      retryText: '再试一次，把小刷子放到化石上。',
      object: {
        label: '小刷子',
        icon: 'brush',
      },
      target: {
        label: '恐龙化石',
      },
    },
    stamp: { icon: 'fossil', label: '恐龙化石' },
    sources: [
      {
        title: 'Smithsonian: Dinosaurs',
        url: 'https://naturalhistory.si.edu/education/teaching-resources/paleontology/dinosaurs',
      },
    ],
    reviewStatus: 'approved',
  },
  {
    id: 'early-human',
    theme: 'natural-history',
    title: '最早的人类',
    shortTitle: '早期人类',
    location: { lat: 0.0, lng: 36.0 },
    illustration: { src: '/artwork/early-human.svg', alt: '两位早期人类在篝火旁制作石头工具' },
    narration: {
      src: '/audio/early-human.m4a',
      transcript:
        '很久以前，人类最早的祖先生活在非洲。他们会站起来走路，也会用石头做工具。大家住在一起，互相帮助。',
      durationSeconds: 16,
    },
    question: '早期人类用什么做工具？',
    facts: [
      '人类最早的祖先生活在非洲。',
      '他们会制作简单的石头工具。',
      '一起生活能帮助大家寻找食物和保护自己。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把石头送到早期人类手中。',
      successText: '早期人类用石头做出了工具。',
      retryText: '再试一次，把石头送给他。',
      object: {
        label: '石头',
        icon: 'stone',
      },
      target: {
        label: '早期人类的手',
      },
    },
    stamp: { icon: 'footprint', label: '人类脚印' },
    sources: [
      {
        title: 'Smithsonian: Introduction to human evolution',
        url: 'https://humanorigins.si.edu/education/introduction-human-evolution',
      },
    ],
    reviewStatus: 'approved',
  },
  {
    id: 'ancient-ocean-life',
    theme: 'natural-history',
    title: '远古海洋生命',
    shortTitle: '远古生命',
    location: { lat: -26.1, lng: 113.5 },
    illustration: { src: '/artwork/ancient-ocean-life.svg', alt: '远古浅海里微小的生命和层层叠叠的石头' },
    narration: {
      src: '/audio/ancient-ocean-life.m4a',
      transcript:
        '地球上的生命最早出现在海洋里。那时的生命非常小，肉眼很难看见。它们慢慢改变了海洋和空气。',
      durationSeconds: 16,
    },
    question: '最早的生命住在哪里？',
    facts: [
      '生命最早出现在海洋里。',
      '早期生命非常微小。',
      '它们经过很久很久，慢慢改变了地球。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把微小生命送回远古海洋。',
      successText: '最早的生命在远古海洋里出现了。',
      retryText: '再试一次，生命最早住在海洋里。',
      object: {
        label: '微小生命',
        icon: 'microbe',
      },
      target: {
        label: '远古海洋',
      },
    },
    stamp: { icon: 'shell', label: '远古贝壳' },
    sources: [
      {
        title: 'Smithsonian Ocean: Early life',
        url: 'https://ocean.si.edu/ocean-life/microbes/early-life',
      },
    ],
    reviewStatus: 'approved',
  },
  {
    id: 'moon',
    theme: 'astronomy',
    title: '月球',
    shortTitle: '月球',
    location: null,
    illustration: { src: '/artwork/moon.svg', alt: '一轮带环形山的月亮挂在地球旁边' },
    narration: {
      src: '/audio/moon.m4a',
      transcript:
        '月球是地球的邻居。它自己不会发光，我们看到的光来自太阳。月球绕着地球转，也会影响海水的潮汐。',
      durationSeconds: 16,
    },
    question: '月球的光来自哪里？',
    facts: [
      '月球是地球唯一的天然卫星。',
      '月球表面有许多环形山。',
      '月球绕着地球转动。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把月球拖进夜空。',
      successText: '夜空亮起来了，月球反射着太阳的光。',
      retryText: '再试一次，把月球放进夜空。',
      object: {
        label: '月球',
        icon: 'moon',
      },
      target: {
        label: '夜空',
      },
    },
    stamp: { icon: 'moon', label: '月亮印章' },
    sources: [{ title: 'NASA: Moon', url: 'https://science.nasa.gov/moon/' }],
    reviewStatus: 'approved',
  },
  {
    id: 'sun',
    theme: 'astronomy',
    title: '太阳',
    shortTitle: '太阳',
    location: null,
    illustration: { src: '/artwork/sun.svg', alt: '温暖的太阳从地平线升起' },
    narration: {
      src: '/audio/sun.m4a',
      transcript:
        '太阳是一颗会发光发热的恒星。它给地球带来白天和温暖。地球绕着太阳转，所以我们会看到日出和日落。',
      durationSeconds: 15,
    },
    question: '太阳给地球带来什么？',
    facts: [
      '太阳是一颗恒星。',
      '太阳给地球带来光和热。',
      '地球绕着太阳运行，形成昼夜变化。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把太阳拖到地平线上。',
      successText: '太阳升起来了，白天变得温暖明亮。',
      retryText: '再试一次，让太阳从地平线升起。',
      object: {
        label: '太阳',
        icon: 'sun',
      },
      target: {
        label: '地平线',
      },
    },
    stamp: { icon: 'sun', label: '太阳印章' },
    sources: [{ title: 'NASA: Sun', url: 'https://science.nasa.gov/sun/' }],
    reviewStatus: 'approved',
  },
  {
    id: 'earth-rotation',
    theme: 'earth-science',
    title: '地球自转',
    shortTitle: '地球自转',
    location: { lat: 23.4, lng: 0 },
    illustration: { src: '/artwork/earth-rotation.svg', alt: '地球沿着自己的轴旋转，日夜交替' },
    narration: {
      src: '/audio/earth-rotation.m4a',
      transcript:
        '地球会绕着自己的轴转圈，这叫自转。朝向太阳的一面是白天，背向太阳的一面是黑夜。地球还会一边自转，一边绕着太阳公转。',
      durationSeconds: 18,
    },
    question: '地球为什么会有一天天亮和天黑？',
    facts: [
      '地球绕着自己的轴转动，叫做自转。',
      '面向太阳的一面是白天，背向太阳的一面是黑夜。',
      '地球一边自转，一边绕着太阳公转。',
    ],
    interaction: {
      type: 'drag-to-target',
      prompt: '把旋转箭头放到地球的轴线上。',
      successText: '地球转起来啦，白天和黑夜轮流出现。',
      retryText: '再试一次，把旋转箭头放到地球的轴线上。',
      object: {
        label: '旋转箭头',
        icon: 'rotate',
      },
      target: {
        label: '地球的轴',
      },
    },
    stamp: { icon: 'earth-day', label: '地球日夜' },
    sources: [
      { title: 'NASA: Earth', url: 'https://science.nasa.gov/earth/' },
      { title: 'NASA: What causes day and night?', url: 'https://spaceplace.nasa.gov/what-is-day-and-night/en/' },
    ],
    reviewStatus: 'approved',
  },
] satisfies KnowledgeSpot[];

export function parseKnowledgeSpots(input: unknown): KnowledgeSpot[] {
  const parsed = knowledgeSpotSchema.array().parse(input);
  const ids = new Set<string>();
  for (const spot of parsed) {
    if (ids.has(spot.id)) {
      throw new Error(`duplicate knowledge spot id: ${spot.id}`);
    }
    ids.add(spot.id);
  }

  const counts = new Map<Theme, number>();
  for (const spot of parsed) {
    counts.set(spot.theme, (counts.get(spot.theme) ?? 0) + 1);
  }
  const expectedCounts: Record<Theme, number> = {
    life: 3,
    'earth-science': 4,
    'natural-history': 3,
    astronomy: 2,
  };
  for (const theme of themeOrder) {
    if (counts.get(theme) !== expectedCounts[theme]) {
      throw new Error(`theme ${theme} must contain ${expectedCounts[theme]} knowledge spots`);
    }
  }
  return parsed;
}

export const knowledgeSpots = parseKnowledgeSpots(rawKnowledgeSpots);
export const skySpots = knowledgeSpots.filter((spot) => spot.theme === 'astronomy');
export const earthSpots = knowledgeSpots.filter((spot) => spot.theme !== 'astronomy');

export function getSpotById(id: string): KnowledgeSpot | undefined {
  return knowledgeSpots.find((spot) => spot.id === id);
}
