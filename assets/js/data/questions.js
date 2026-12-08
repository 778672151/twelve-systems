// 60 条李克特自评 + 3 道场外题。
// 每维 5 条，其中 1 条反向题；5 点符合度；不显示维度名。
// 题目按维度轮转排序，每页 6 条，尽量让同一页出现不同维度。

export const QUESTION_COUNT = 60;
export const PAGE_SIZE = 6;

export const LIKERT_LABELS = ['完全不像我', '不太像我', '不确定', '比较像我', '非常像我'];
export const LIKERT_SHORT = ['不像', '偏不像', '中间', '偏像', '很像'];

const DIM_ORDER = [
  'gravity',
  'buoyancy',
  'radio',
  'deepsea',
  'moon',
  'earth',
  'yujiao',
  'aoshen',
  'sober',
  'guard',
  'reliant',
  'light',
];

// 每个维度 4 条正向 + 1 条反向。反向题用来检查作答一致性，不单独构成一个维度。
const ITEMS_BY_DIM = {
  gravity: [
    { id: 'g1', reverse: false, text: '我会把和对方的以后放进自己的计划里，哪怕只是下个月。' },
    { id: 'g2', reverse: false, text: '关系稳定对我来说，比一时的心动更重要。' },
    { id: 'g3', reverse: false, text: '对方需要的时候，我愿意把手头的事放一放。' },
    { id: 'g4', reverse: false, text: '我会记得我们之间那些只有两个人才懂的小约定。' },
    { id: 'g5', reverse: true, text: '关系在我生活里排得很靠后，有没有都行。' },
  ],
  buoyancy: [
    { id: 'b1', reverse: false, text: '关系有波动时，我通常还能把注意力放回自己的工作或生活。' },
    { id: 'b2', reverse: false, text: '我喜欢两个人靠近，但也需要一段完全属于自己的时间。' },
    { id: 'b3', reverse: false, text: '对方情绪不好时，我不会立刻觉得那是我的责任。' },
    { id: 'b4', reverse: false, text: '我能一个人待着，并且不觉得那是被丢下。' },
    { id: 'b5', reverse: true, text: '一旦关系有波动，我很难把注意力放回自己的生活。' },
  ],
  radio: [
    { id: 'r1', reverse: false, text: '想要什么，我常常先用一句玩笑或暗示探探路。' },
    { id: 'r2', reverse: false, text: '对方回得慢，我会从字里行间猜他今天的态度。' },
    { id: 'r3', reverse: false, text: '有些话我不会直接说，会等对方先开口。' },
    { id: 'r4', reverse: false, text: '我会用一些不明显的小动作，看看对方会不会注意到我。' },
    { id: 'r5', reverse: true, text: '我很少去猜对方话里的意思，猜来猜去太累。' },
  ],
  deepsea: [
    { id: 'd1', reverse: false, text: '真正难受的时候，我倾向于自己消化，不太会马上说出来。' },
    { id: 'd2', reverse: false, text: '我会先观察对方怎么做，再决定自己要露出多少。' },
    { id: 'd3', reverse: false, text: '相比把心事讲出来，我更需要一个人待一会儿。' },
    { id: 'd4', reverse: false, text: '我需要很长时间，才会把一个人放进我最私人的那部分生活。' },
    { id: 'd5', reverse: true, text: '我的情绪和心事，很容易对亲近的人全盘托出。' },
  ],
  moon: [
    { id: 'm1', reverse: false, text: '对方语气冷一点，我一整天都会有点不对劲。' },
    { id: 'm2', reverse: false, text: '被认真回应的时候，我会明显松下来。' },
    { id: 'm3', reverse: false, text: '对方一句无心的评价，会让我半天提不起劲。' },
    { id: 'm4', reverse: false, text: '关系里的温度变化，很容易影响我做别的事的状态。' },
    { id: 'm5', reverse: true, text: '对方的态度冷一点，我的心情也不太会受影响。' },
  ],
  earth: [
    { id: 'e1', reverse: false, text: '对方随口说过想要什么，我会记在心里，找机会做到。' },
    { id: 'e2', reverse: false, text: '我表达在意的方式，通常是处理具体的事。' },
    { id: 'e3', reverse: false, text: '约会、行程、生活里的细节，我通常愿意去安排。' },
    { id: 'e4', reverse: false, text: '对方生病或忙乱时，我会先想能帮他解决什么。' },
    { id: 'e5', reverse: true, text: '纪念日、药、房租这些具体的事，我常常顾不上。' },
  ],
  yujiao: [
    { id: 'y1', reverse: false, text: '对方没有及时回复，我会忍不住想是不是自己说错了什么。' },
    { id: 'y2', reverse: false, text: '我需要对方明确告诉我「我还在」，才会安心。' },
    { id: 'y3', reverse: false, text: '关系里一点不确定，会让我反复检查之前的对话。' },
    { id: 'y4', reverse: false, text: '我容易担心对方有一天会突然不需要我了。' },
    { id: 'y5', reverse: true, text: '对方晚回消息，我通常不会往坏处想。' },
  ],
  aoshen: [
    { id: 'a1', reverse: false, text: '有矛盾时，我宁愿先冷着，也不想显得是我更在乎。' },
    { id: 'a2', reverse: false, text: '心里已经软了，嘴上还是不太愿意先低头。' },
    { id: 'a3', reverse: false, text: '受伤的时候，我会先把自己收起来，不让对方看见。' },
    { id: 'a4', reverse: false, text: '我不喜欢在关系里表现得需要别人，那会让我不自在。' },
    { id: 'a5', reverse: true, text: '有矛盾时，我通常愿意先开口，不太在意谁先低头。' },
  ],
  sober: [
    { id: 's1', reverse: false, text: '关系里让我不舒服的地方，我会尽量当面说清楚。' },
    { id: 's2', reverse: false, text: '我能分清「我喜欢他」和「他适合我」。' },
    { id: 's3', reverse: false, text: '对方越过我的边界时，我会明确说不。' },
    { id: 's4', reverse: false, text: '做决定前，我会先看事实，再看情绪。' },
    { id: 's5', reverse: true, text: '关系里不舒服的地方，我常常忍着，不想把话说清楚。' },
  ],
  guard: [
    { id: 'u1', reverse: false, text: '对方状态不好时，我会不自觉地把他的情绪当成自己的任务。' },
    { id: 'u2', reverse: false, text: '我常常先照顾别人的需要，再考虑自己。' },
    { id: 'u3', reverse: false, text: '如果对方因为我而不开心，我会马上想办法补偿，哪怕不是我的错。' },
    { id: 'u4', reverse: false, text: '关系里的事，我习惯多做一些，怕对方撑不住。' },
    { id: 'u5', reverse: true, text: '对方状态不好时，我通常能把自己照顾好，不会把责任都揽过来。' },
  ],
  reliant: [
    { id: 'l1', reverse: false, text: '关系里的大事，我更容易等对方拿主意。' },
    { id: 'l2', reverse: false, text: '一个人待久了，我会很想有个人在身边，哪怕不说话。' },
    { id: 'l3', reverse: false, text: '对方不在的时候，我容易觉得生活少了一个支点。' },
    { id: 'l4', reverse: false, text: '遇到不确定的事，我会先问对方的意见，再决定。' },
    { id: 'l5', reverse: true, text: '关系里的大事，我通常自己拿主意，不太需要对方替我决定。' },
  ],
  light: [
    { id: 't1', reverse: false, text: '关系一旦开始谈未来，我会本能地想往后退一点。' },
    { id: 't2', reverse: false, text: '我喜欢轻松、有趣的关系，不太想太早定义它。' },
    { id: 't3', reverse: false, text: '当对方越来越认真，我会开始想自己是不是还没准备好。' },
    { id: 't4', reverse: false, text: '比起深度绑定，我更享受当下相处的感觉。' },
    { id: 't5', reverse: true, text: '关系一旦认真起来，我反而更愿意往里走。' },
  ],
};

function buildQuestions() {
  const byDim = {};

  for (let dimIndex = 0; dimIndex < DIM_ORDER.length; dimIndex += 1) {
    const code = DIM_ORDER[dimIndex];
    const items = ITEMS_BY_DIM[code].map((item) => ({ ...item, dim: code }));
    const reverseIndex = items.findIndex((item) => item.reverse);
    if (reverseIndex < 0) throw new Error(`${code} 缺少反向题`);
    const [reverse] = items.splice(reverseIndex, 1);
    const position = (dimIndex * 2 + 2) % 5;
    items.splice(position, 0, reverse);
    byDim[code] = items;
  }

  const ordered = [];
  for (let round = 0; round < 5; round += 1) {
    for (const code of DIM_ORDER) ordered.push(byDim[code][round]);
  }
  return ordered;
}

export const QUESTIONS = buildQuestions();

export const PAGES = Array.from({ length: Math.ceil(QUESTIONS.length / PAGE_SIZE) }, (_, index) =>
  QUESTIONS.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE)
);

export const PAGE_LABELS = [
  '日常反应',
  '靠近与退后',
  '被看见的时候',
  '不确定的时候',
  '照顾与边界',
  '说开之前',
  '认真起来',
  '一个人的时候',
  '关系里的位置',
  '最后几组',
];

export const EXTRAS = [
  {
    id: 'x01',
    type: 'state',
    scene: '先不急着做题。',
    prompt: '最近一个月，你对感情的状态更接近——',
    options: [
      { id: 'x01a', value: 'approach', text: '想靠近一个人，也愿意让对方靠近。' },
      { id: 'x01b', value: 'confirm', text: '已经在关系里，但还在反复确认。' },
      { id: 'x01c', value: 'retreat', text: '有点累，想先退一步。' },
      { id: 'x01d', value: 'self', text: '先把自己过好，感情的事不急。' },
    ],
  },
  {
    id: 'x02',
    type: 'weather',
    scene: '换个方式问。',
    prompt: '如果用天气形容你现在的感情——',
    options: [
      { id: 'x02a', value: 'rain', text: '小雨：有点湿，但还算安静。' },
      { id: 'x02b', value: 'clear', text: '晴天：明亮，也愿意晒一晒。' },
      { id: 'x02c', value: 'fog', text: '起雾：看得见轮廓，看不清路。' },
      { id: 'x02d', value: 'wind', text: '有风：不确定往哪吹，但不闷。' },
    ],
  },
  {
    id: 'x03',
    type: 'wish',
    scene: '最后一问。',
    prompt: '你现在最希望对方——',
    options: [
      { id: 'x03a', value: 'words', text: '把话说清楚，别让我猜。' },
      { id: 'x03b', value: 'deeds', text: '多做一点，比说好听的有用。' },
      { id: 'x03c', value: 'space', text: '给我一点空间，别靠太近。' },
      { id: 'x03d', value: 'company', text: '陪着我，不用做什么。' },
    ],
  },
];

export const TOTAL_STEPS = PAGES.length + EXTRAS.length;
