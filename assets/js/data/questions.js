// 72 条李克特自评 + 3 道场外题。
// 每维 6 条，其中 2 条反向题；5 点符合度；不显示维度名。
// 题目按维度轮转排序，每页 6 条，尽量让同一页出现不同维度。

export const QUESTION_COUNT = 72;
export const PAGE_SIZE = 6;

export const LIKERT_LABELS = ['完全不像我', '不太像我', '说不好', '比较像我', '非常像我'];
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

// 每个维度 4 条正向 + 2 条反向。反向题用来检查作答一致性，不单独构成一个维度。
const ITEMS_BY_DIM = {
  gravity: [
    { id: 'g1', reverse: false, text: '到了做下个月计划的时候，我会自然地把对方的时间算进去。' },
    { id: 'g2', reverse: false, text: '换工作、搬家这类大事，我会先想到它会怎样影响我们的关系。' },
    { id: 'g3', reverse: false, text: '关系稳定下来之后，我愿意为两个人的以后做具体准备。' },
    { id: 'g4', reverse: false, text: '我们之间的小约定，我通常记得比对方还清楚。' },
    { id: 'g5', reverse: true, text: '我很少把对方放进我的长期计划里。' },
    { id: 'g6', reverse: true, text: '即使关系稳定，我也不太愿意为两个人的以后调整自己的安排。' },
  ],
  buoyancy: [
    { id: 'b1', reverse: false, text: '关系出问题的时候，我还能把注意力放回工作或生活，哪怕只是一部分。' },
    { id: 'b2', reverse: false, text: '再喜欢一个人，我也需要一段不用报备、完全属于自己的时间。' },
    { id: 'b3', reverse: false, text: '对方情绪不好时，我会关心，但不会立刻觉得那是我必须解决的事。' },
    { id: 'b4', reverse: false, text: '一个人待着的时候，我通常不觉得那是被丢下。' },
    { id: 'b5', reverse: true, text: '关系一有波动，我就很难把注意力放回自己的生活。' },
    { id: 'b6', reverse: true, text: '分开一段时间，我很难自己把日子安排好。' },
  ],
  radio: [
    { id: 'r1', reverse: false, text: '想要什么，我常常先用一句玩笑或暗示探探路。' },
    { id: 'r2', reverse: false, text: '对方回得慢，我会从字里行间猜他今天的态度。' },
    { id: 'r3', reverse: false, text: '有些话我不会直接说，会等对方先开口。' },
    { id: 'r4', reverse: false, text: '我会用一些不明显的小动作，看看对方会不会注意到我。' },
    { id: 'r5', reverse: true, text: '我很少去猜对方话里的意思，猜来猜去太累。' },
    { id: 'r6', reverse: true, text: '如果想要什么，我通常会直接说，不太用暗示。' },
  ],
  deepsea: [
    { id: 'd1', reverse: false, text: '真正难受的时候，我倾向于自己消化，不太会马上说出来。' },
    { id: 'd2', reverse: false, text: '我会先观察对方怎么做，再决定自己要露出多少。' },
    { id: 'd3', reverse: false, text: '相比把心事讲出来，我更需要一个人待一会儿。' },
    { id: 'd4', reverse: false, text: '我需要很长时间，才会把一个人放进我最私人的那部分生活。' },
    { id: 'd5', reverse: true, text: '我的情绪和心事，很容易对亲近的人全盘托出。' },
    { id: 'd6', reverse: true, text: '刚认识不久，我就愿意把很私人的事告诉对方。' },
  ],
  moon: [
    { id: 'm1', reverse: false, text: '对方语气冷一点，我一整天都会有点不对劲。' },
    { id: 'm2', reverse: false, text: '被认真回应的时候，我会明显松下来。' },
    { id: 'm3', reverse: false, text: '对方一句无心的评价，会让我半天提不起劲。' },
    { id: 'm4', reverse: false, text: '关系里的温度变化，很容易影响我做别的事的状态。' },
    { id: 'm5', reverse: true, text: '对方的态度冷一点，我的心情也不太会受影响。' },
    { id: 'm6', reverse: true, text: '纪念日、小惊喜这些事，我通常不太在意。' },
  ],
  earth: [
    { id: 'e1', reverse: false, text: '对方随口说过想要什么，我会记在心里，找机会做到。' },
    { id: 'e2', reverse: false, text: '我表达在意的方式，通常是处理具体的事。' },
    { id: 'e3', reverse: false, text: '约会、行程、生活里的细节，我通常愿意去安排。' },
    { id: 'e4', reverse: false, text: '对方生病或忙乱时，我会先想能帮他解决什么。' },
    { id: 'e5', reverse: true, text: '纪念日、药、房租这些具体的事，我常常顾不上。' },
    { id: 'e6', reverse: true, text: '对方生活里缺什么，我通常不太会注意到。' },
  ],
  yujiao: [
    { id: 'y1', reverse: false, text: '对方没有及时回复，我会忍不住想是不是自己说错了什么。' },
    { id: 'y2', reverse: false, text: '我需要对方明确告诉我“我还在”，才会安心。' },
    { id: 'y3', reverse: false, text: '关系里一点不确定，会让我反复检查之前的对话。' },
    { id: 'y4', reverse: false, text: '我容易担心对方有一天会突然不需要我了。' },
    { id: 'y5', reverse: true, text: '对方晚回消息，我通常不会往坏处想。' },
    { id: 'y6', reverse: true, text: '对方和别人亲近时，我一般不太会吃醋。' },
  ],
  aoshen: [
    { id: 'a1', reverse: false, text: '有矛盾时，我宁愿先冷着，也不想显得是我更在乎。' },
    { id: 'a2', reverse: false, text: '心里已经软了，嘴上还是不太愿意先低头。' },
    { id: 'a3', reverse: false, text: '受伤的时候，我会先把自己收起来，不让对方看见。' },
    { id: 'a4', reverse: false, text: '我不喜欢在关系里表现得需要别人，那会让我不自在。' },
    { id: 'a5', reverse: true, text: '有矛盾时，我通常愿意先开口，不太在意谁先低头。' },
    { id: 'a6', reverse: true, text: '难受的时候，我不太会藏，愿意让对方看见。' },
  ],
  sober: [
    { id: 's1', reverse: false, text: '关系里让我不舒服的地方，我会尽量当面说清楚。' },
    { id: 's2', reverse: false, text: '我能分清“我喜欢他”和“他适合我”。' },
    { id: 's3', reverse: false, text: '对方越过我的边界时，我会明确说不。' },
    { id: 's4', reverse: false, text: '做决定前，我会先看事实，再看情绪。' },
    { id: 's5', reverse: true, text: '关系里不舒服的地方，我常常忍着，不想把话说清楚。' },
    { id: 's6', reverse: true, text: '只要喜欢，对方越过我的底线，我也容易算了。' },
  ],
  guard: [
    { id: 'u1', reverse: false, text: '对方状态不好时，我会不自觉地把他的情绪当成自己的任务。' },
    { id: 'u2', reverse: false, text: '我常常先照顾别人的需要，再考虑自己。' },
    { id: 'u3', reverse: false, text: '如果对方因为我而不开心，我会马上想办法补偿，哪怕不是我的错。' },
    { id: 'u4', reverse: false, text: '关系里的事，我习惯多做一些，怕对方撑不住。' },
    { id: 'u5', reverse: true, text: '对方状态不好时，我通常能把自己照顾好，不会把责任都揽过来。' },
    { id: 'u6', reverse: true, text: '对方遇到问题，我通常觉得那是他自己的事，不太会主动接手。' },
  ],
  reliant: [
    { id: 'l1', reverse: false, text: '关系里的大事，我更容易等对方拿主意。' },
    { id: 'l2', reverse: false, text: '一个人待久了，我会很想有个人在身边，哪怕不说话。' },
    { id: 'l3', reverse: false, text: '对方不在的时候，我容易觉得生活少了一个支点。' },
    { id: 'l4', reverse: false, text: '遇到不确定的事，我会先问对方的意见，再决定。' },
    { id: 'l5', reverse: true, text: '关系里的大事，我通常自己拿主意，不太需要对方替我决定。' },
    { id: 'l6', reverse: true, text: '一个人待着的时候，我很少觉得需要有人在旁边。' },
  ],
  light: [
    { id: 't1', reverse: false, text: '关系一旦开始谈未来，我会本能地想往后退一点。' },
    { id: 't2', reverse: false, text: '我喜欢轻松、有趣的关系，不太想太早定义它。' },
    { id: 't3', reverse: false, text: '当对方越来越认真，我会开始想自己是不是还没准备好。' },
    { id: 't4', reverse: false, text: '比起深度绑定，我更享受当下相处的感觉。' },
    { id: 't5', reverse: true, text: '关系一旦认真起来，我反而更愿意往里走。' },
    { id: 't6', reverse: true, text: '我很早就想和对方把关系定下来。' },
  ],
};

function buildQuestions() {
  const byDim = {};

  for (let dimIndex = 0; dimIndex < DIM_ORDER.length; dimIndex += 1) {
    const code = DIM_ORDER[dimIndex];
    const items = ITEMS_BY_DIM[code].map((item) => ({ ...item, dim: code }));
    const reverseItems = items.filter((item) => item.reverse);
    const positiveItems = items.filter((item) => !item.reverse);
    if (reverseItems.length !== 2) throw new Error(`${code} 需要 2 条反向题`);

    // 两个反向题隔开，避免连续两条都是反向表述。
    const first = (dimIndex * 2 + 2) % 6;
    const second = (first + 3) % 6;
    const slots = Array(6);
    slots[first] = reverseItems[0];
    slots[second] = reverseItems[1];
    let positiveIndex = 0;
    for (let i = 0; i < slots.length; i += 1) {
      if (!slots[i]) {
        slots[i] = positiveItems[positiveIndex];
        positiveIndex += 1;
      }
    }
    byDim[code] = slots;
  }

  const ordered = [];
  for (let round = 0; round < 6; round += 1) {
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
  '对方注意到你的时候',
  '不确定的时候',
  '照顾与边界',
  '说开之前',
  '认真起来',
  '一个人的时候',
  '关系里的位置',
  '未来与承诺',
  '争执之后',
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
