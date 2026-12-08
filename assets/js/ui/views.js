import { h } from './dom.js';
import { DIMS, DIM_BY_CODE } from '../data/dims.js';
import {
  PAGES,
  PAGE_LABELS,
  EXTRAS,
  QUESTION_COUNT,
  LIKERT_LABELS,
} from '../data/questions.js';
import { compassArt, orbitSVG, sigilOf } from './art.js';

function sectionHead(num, title, note) {
  return h(
    'div',
    { class: 'section-head' },
    h('span', { class: 'section-num' }, num),
    h('h2', { class: 'section-title' }, title),
    note ? h('span', { class: 'section-note' }, note) : null
  );
}

export function renderLanding({ hasSaved, onStart, onResume, onMethod }) {
  const copy = h(
    'div',
    { class: 'landing-copy' },
    h('p', { class: 'eyebrow' }, 'A TWELVE-DIMENSION STUDY'),
    h(
      'h1',
      { class: 'landing-title' },
      h('span', { class: 'title-main' }, '十二系'),
      h('span', { class: 'title-sub' }, '情感投入测评')
    ),
    h('p', {
      class: 'landing-lede',
      html:
        '有人一认真就开始安排下个月，有人要留一扇能随时打开的窗，也有人先把话藏进一首歌。' +
        '十二系不比较哪种爱更好，它拆开的是你在一段关系里<strong>怎么放时间、怎么要回应、怎么保护自己</strong>。' +
        '72 条自评，十二个维度分开计分；做完你会得到主人设、辅助人设，和一张十二维分布图。',
    }),
    h(
      'div',
      { class: 'meta-row' },
      h('span', { class: 'meta-chip' }, h('b', {}, String(QUESTION_COUNT)), h('span', {}, '条自评')),
      h('span', { class: 'meta-chip' }, h('b', {}, '7–8'), h('span', {}, '分钟')),
      h('span', { class: 'meta-chip' }, h('b', {}, '12'), h('span', {}, '维画像'))
    ),
    h(
      'div',
      { class: 'cta-row' },
      h('button', { class: 'btn', type: 'button', onClick: onStart }, '开始测试', h('span', { 'aria-hidden': 'true' }, '→')),
      hasSaved
        ? h('button', { class: 'btn btn-ghost', type: 'button', onClick: onResume }, '继续上次')
        : h('button', { class: 'btn btn-ghost', type: 'button', onClick: onMethod }, '先看方法')
    ),
    h('p', { class: 'landing-note' }, '没有对错，也没有「应该选哪个」。按第一反应，通常最接近你。')
  );

  const panel = h(
    'aside',
    { class: 'bars-panel', 'aria-label': '十二系形态示意' },
    h(
      'div',
      { class: 'panel-head' },
      h(
        'div',
        {},
        h('p', { class: 'panel-kicker' }, '12 DIMENSIONS'),
        h('p', { class: 'panel-title' }, '十二种把在意放进去的方式')
      ),
      h('span', { class: 'panel-kicker' }, 'FORM STUDY')
    ),
    h('div', { class: 'panel-body', html: compassArt() }),
    h(
      'div',
      { class: 'panel-foot' },
      h('span', {}, '形态示意 · 不是你的结果'),
      h('span', {}, '01 — 12')
    )
  );

  return h('section', { class: 'landing' }, copy, panel);
}

function likertRow(question, index, value, onLikert) {
  return h(
    'div',
    { class: `likert-item${value ? ' is-answered' : ''}` },
    h(
      'div',
      { class: 'likert-copy' },
      h('span', { class: 'likert-index', 'aria-hidden': 'true' }, String(index + 1).padStart(2, '0')),
      h('p', { class: 'likert-statement' }, question.text)
    ),
    h(
      'div',
      { class: 'likert-scale', role: 'group', 'aria-label': `第 ${index + 1} 条：${question.text}` },
      ...LIKERT_LABELS.map((label, labelIndex) => {
        const optionValue = labelIndex + 1;
        const selected = value === optionValue;
        return h(
          'button',
          {
            class: `likert-btn${selected ? ' is-selected' : ''}`,
            type: 'button',
            'aria-pressed': selected ? 'true' : 'false',
            'aria-label': label,
            title: label,
            onClick: () => onLikert(index, optionValue),
          },
          h('span', { class: 'likert-dot', 'aria-hidden': 'true' }, String(optionValue)),
          h('span', { class: 'likert-word' }, label)
        );
      })
    )
  );
}

export function renderQuiz({
  step,
  totalSteps,
  page,
  pageStart,
  pageLabel,
  answers,
  extraAnswers,
  extra,
  locked,
  onLikert,
  onExtra,
  onNext,
  onBack,
}) {
  const isExtra = Boolean(extra);
  const extraIndex = isExtra ? EXTRAS.findIndex((item) => item.id === extra.id) : -1;
  const progress = ((step + 1) / totalSteps) * 100;
  const sectionLabel = isExtra
    ? `场外题 · ${extraIndex + 1} / ${EXTRAS.length}`
    : `${pageLabel} · 第 ${step + 1} / ${PAGES.length} 组`;

  const head = h(
    'div',
    { class: 'quiz-head' },
    h('span', { class: 'quiz-section' }, sectionLabel),
    h('span', { class: 'quiz-count' }, '第 ', h('b', {}, String(step + 1)), ' / ', totalSteps, ' 步')
  );

  const track = h(
    'div',
    {
      class: 'progress-track',
      role: 'progressbar',
      'aria-valuemin': '1',
      'aria-valuemax': String(totalSteps),
      'aria-valuenow': String(step + 1),
    },
    h('div', { class: 'progress-fill', style: { width: `${progress}%` } })
  );

  if (isExtra) {
    const selected = extraAnswers?.[extraIndex];
    const extraSelected = extra.options.find((option) => option.id === selected);
    return h(
      'section',
      { class: 'quiz quiz-extra', 'data-question-id': extra.id },
      h('div', { class: 'quiz-top' }, head, track),
      h(
        'div',
        { class: 'question' },
        h('p', { class: 'question-scene' }, `${extra.scene} · 不计分 · 只作注脚`),
        h('h2', { class: 'question-title' }, extra.prompt),
        h(
          'div',
          { class: 'options', role: 'group', 'aria-label': '选项' },
          ...extra.options.map((option, optionIndex) =>
            h(
              'button',
              {
                class: `option${extraSelected?.id === option.id ? ' is-selected' : ''}`,
                type: 'button',
                'aria-pressed': extraSelected?.id === option.id ? 'true' : 'false',
                disabled: locked,
                onClick: () => onExtra(option.id),
              },
              h('span', { class: 'option-key', 'aria-hidden': 'true' }, String.fromCharCode(65 + optionIndex)),
              h('span', { class: 'option-text' }, option.text)
            )
          )
        )
      ),
      h(
        'div',
        { class: 'quiz-foot' },
        h('button', { class: 'back-btn', type: 'button', disabled: step === 0, onClick: onBack }, '← 上一组'),
        h('p', { class: 'quiz-foot-note' }, locked ? '正在翻页…' : '按 1–4 选择，← 返回上一组')
      )
    );
  }

  const answeredCount = page.filter((question, offset) => {
    const value = answers[pageStart + offset];
    return Number.isInteger(value) && value >= 1 && value <= 5;
  }).length;
  const remaining = page.length - answeredCount;

  return h(
    'section',
    { class: 'quiz quiz-likert' },
    h('div', { class: 'quiz-top' }, head, track),
    h(
      'div',
      { class: 'quiz-lede' },
      h('p', { class: 'question-scene' }, '按第一反应选。想的是你在一段你在意的关系里通常怎么反应，不是理想中的自己。'),
      h('p', { class: 'quiz-scale-note' }, '1 完全不像我 · 3 说不好 · 5 非常像我；每条单独判断，不用前后统一。')
    ),
    h(
      'div',
      { class: 'likert-list' },
      ...page.map((question, offset) => {
        const index = pageStart + offset;
        return likertRow(question, index, answers[index], onLikert);
      })
    ),
    h(
      'div',
      { class: 'quiz-foot quiz-foot-likert' },
      h('button', { class: 'back-btn', type: 'button', disabled: step === 0, onClick: onBack }, '← 上一组'),
      h(
        'div',
        { class: 'quiz-next-wrap' },
        h(
          'p',
          { class: 'quiz-foot-note' },
          locked ? '正在翻页…' : remaining > 0 ? `还有 ${remaining} 条没选` : '这一组填完了，继续'
        ),
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            disabled: remaining > 0 || locked,
            onClick: onNext,
          },
          remaining > 0 ? '继续' : step >= totalSteps - 1 ? '看结果' : '继续',
          h('span', { 'aria-hidden': 'true' }, '→')
        )
      )
    )
  );
}

function metaCard(label, value, small, note, extra = null) {
  return h(
    'div',
    { class: 'meta-card' },
    h('p', { class: 'meta-label' }, label),
    h('p', { class: 'meta-value' }, value, small ? h('small', {}, small) : null),
    note ? h('p', { class: 'meta-note' }, note) : null,
    extra
  );
}

export function renderResult({ result, onShare, onCopy, onRetake, onHome, onMethod }) {
  const dim = DIM_BY_CODE[result.primary.code];
  const second = DIM_BY_CODE[result.secondary.code];
  const matchDim = DIM_BY_CODE[dim.match.code];
  const clashDim = DIM_BY_CODE[dim.clash.code];
  const consistency = result.consistency === null ? '—' : String(result.consistency);

  const hero = h(
    'section',
    { class: 'result-hero', style: { '--accent': dim.color } },
    h('span', { class: 'hero-ghost', 'aria-hidden': 'true' }, sigilOf(dim)),
    h(
      'div',
      { class: 'hero-top' },
      h('span', {}, 'RESULT / 情感投入画像'),
      h('span', { class: 'hero-badge' }, result.isDual ? '双主设 · 并列' : '主人设 · 01 / 12')
    ),
    h(
      'div',
      { class: 'hero-grid' },
      h(
        'div',
        { class: 'hero-copy' },
        h('p', { class: 'eyebrow' }, 'PRIMARY ARCHETYPE'),
        h('h1', { class: 'hero-name' }, dim.name),
        h('p', { class: 'hero-en' }, `${dim.en} · ${dim.keyword}`),
        h('p', { class: 'hero-line' }, `「${dim.oneLiner}」`),
        h('div', { class: 'hero-tags' }, ...dim.tags.map((tag) => h('span', { class: 'tag' }, tag)))
      ),
      h('div', { class: 'hero-art', html: orbitSVG(result.ranked) })
    )
  );

  const meta = h(
    'section',
    { class: 'result-meta', 'aria-label': '结果概览' },
    metaCard(
      'CLARITY / 清晰度',
      `${result.clarity}%`,
      null,
      `这次答案的集中程度。作答一致性 ${consistency}% 只检查反向题和同维题有没有明显打架，不是信度。`,
      h('div', { class: 'clarity-track' }, h('div', { class: 'clarity-fill', style: { '--w': `${result.clarity}%` } }))
    ),
    metaCard(
      'TOP DIMENSION / 最高维',
      dim.name,
      `${result.primary.score} 分`,
      '6 条题的键控均值，换算成 0–100。'
    ),
    metaCard(
      'HIDDEN COMBO / 隐藏组合',
      result.combo ? result.combo.name : '未触发',
      result.combo ? '已点亮' : '阈值 75',
      result.combo ? result.combo.line : '没触发只说明这次没有两个维度一起冲高，不代表你不典型。'
    )
  );

  const quality =
    result.quality && result.quality.level === 'watch'
      ? h('p', { class: 'quality-note' }, result.quality.text)
      : null;

  const profile = h(
    'section',
    { class: 'section' },
    sectionHead('01', '十二维分布', '按得分从高到低'),
    h(
      'div',
      { class: 'bars-list' },
      ...result.ranked.map((item, index) => {
        const itemDim = DIM_BY_CODE[item.code];
        return h(
          'div',
          {
            class: `bar-row${item.code === result.primary.code ? ' is-top' : ''}`,
            style: { '--c': itemDim.color, '--w': `${item.score}%`, '--d': `${index * 26}ms` },
          },
          h('span', { class: 'row-label' }, h('span', { class: 'row-dot' }), itemDim.name),
          h('div', { class: 'row-track', 'aria-hidden': 'true' }, h('div', { class: 'row-fill' })),
          h('span', { class: 'row-value' }, String(item.score)),
          h('span', { class: 'row-count' }, '6 题')
        );
      })
    )
  );

  const reading = h(
    'section',
    { class: 'section' },
    sectionHead('02', '这张图怎么读', '先看整体，再看细节'),
    h(
      'div',
      { class: 'reading-grid' },
      h(
        'div',
        { class: 'read-card is-overview' },
        h('span', { class: 'read-label' }, 'OVERVIEW / 总览'),
        h('p', { class: 'read-text' }, dim.intro)
      ),
      h(
        'div',
        { class: 'read-card is-strength' },
        h('span', { class: 'read-label' }, 'STRENGTH / 长处'),
        h('p', { class: 'read-text' }, dim.strength)
      ),
      h(
        'div',
        { class: 'read-card is-cost' },
        h('span', { class: 'read-label' }, 'COST / 代价'),
        h('p', { class: 'read-text' }, dim.cost)
      ),
      h(
        'div',
        { class: 'read-card is-misread' },
        h('span', { class: 'read-label' }, 'MISREAD / 常被误读'),
        h('p', { class: 'read-text' }, dim.misread)
      ),
      h(
        'div',
        { class: 'read-card is-task' },
        h('span', { class: 'read-label' }, 'ONE SMALL THING / 今天可以做'),
        h('p', { class: 'read-text' }, dim.task)
      )
    )
  );

  const scenes = h(
    'section',
    { class: 'section' },
    sectionHead('03', '三个具体时刻', '看看像不像你'),
    h(
      'ul',
      { class: 'scene-list' },
      ...dim.scenes.map((scene, index) =>
        h('li', { class: 'scene-item' }, h('span', { class: 'scene-index' }, String(index + 1).padStart(2, '0')), h('p', {}, scene))
      )
    )
  );

  const evidence =
    result.primary.evidence.length > 0
      ? h(
          'section',
          { class: 'section' },
          sectionHead('04', '你的答案在说什么', '从你给分最高的陈述里回看'),
          h(
            'div',
            { class: 'evidence-list' },
            ...result.primary.evidence.map((item, index) =>
              h(
                'div',
                { class: 'evidence-item' },
                h('span', { class: 'evidence-index' }, String(index + 1).padStart(2, '0')),
                h('p', { class: 'evidence-q' }, item.text),
                h('p', { class: 'evidence-a' }, `「${item.response}」`)
              )
            )
          )
        )
      : null;

  const relations = h(
    'section',
    { class: 'section' },
    sectionHead('05', '你和别人的接口', '看相处顺不顺'),
    h(
      'div',
      { class: 'relations' },
      h(
        'div',
        { class: 'relation-card' },
        h('span', { class: 'relation-kind' }, 'MATCH / 合得来'),
        h('p', { class: 'relation-name' }, h('span', { class: 'row-dot', style: { '--c': matchDim.color } }), matchDim.name),
        h('p', { class: 'relation-why' }, dim.match.why)
      ),
      h(
        'div',
        { class: 'relation-card' },
        h('span', { class: 'relation-kind' }, 'FRICTION / 容易卡住'),
        h('p', { class: 'relation-name' }, h('span', { class: 'row-dot', style: { '--c': clashDim.color } }), clashDim.name),
        h('p', { class: 'relation-why' }, dim.clash.why)
      )
    )
  );

  const aux = h(
    'section',
    { class: 'section' },
    sectionHead('06', result.isDual ? '另一个并列的你' : '你的辅助人设', result.isDual ? '两套系统同时运转' : '第二高，不是替补'),
    h(
      'div',
      { class: 'aux-card', style: { '--c': second.color } },
      h('div', { class: 'aux-seal', 'aria-hidden': 'true' }, sigilOf(second)),
      h(
        'div',
        {},
        h('p', { class: 'aux-name' }, second.name, h('small', {}, second.en.toUpperCase())),
        h('p', { class: 'aux-text' }, result.isDual ? `你身上同时跑着${dim.name}和${second.name}两套系统。它们不一定谁管谁，更像两个轮子：一个负责${dim.keyword}，一个负责${second.keyword}。` : second.support),
        h('p', { class: 'aux-quote' }, `「${second.oneLiner}」`)
      )
    )
  );

  const extraEntries = [
    ['state', '此刻状态', result.extras.state],
    ['weather', '关系天气', result.extras.weather],
    ['wish', '你想要的', result.extras.wish],
  ].filter(([, , value]) => value);

  const extras =
    extraEntries.length > 0
      ? h(
          'section',
          { class: 'section' },
          sectionHead('07', '场外三问', '不计分，只作注脚'),
          h(
            'div',
            { class: 'extras' },
            ...extraEntries.map(([, label, value]) =>
              h(
                'div',
                { class: 'extra-chip' },
                h('span', { class: 'extra-label' }, label),
                h('span', { class: 'extra-value' }, value.label),
                h('span', { class: 'extra-text' }, value.text)
              )
            )
          )
        )
      : null;

  const end = h(
    'section',
    { class: 'result-end' },
    h(
      'p',
      { class: 'result-end-lede' },
      '这是一张此刻的自画像，不是判决书。人会变，关系也会变，同一套题隔一段时间再做，分布可能不一样。' +
        '哪一句不像你，可以不认领；哪一句让你松了口气，可以把它当一个开始。' +
        '它不构成心理诊断，也不能替代专业支持。'
    ),
    h(
      'div',
      { class: 'action-row' },
      h('button', { class: 'btn', type: 'button', onClick: onRetake }, '再测一次'),
      h('button', { class: 'btn btn-ghost', type: 'button', onClick: onCopy }, '复制结果文字'),
      h('button', { class: 'btn btn-ghost', type: 'button', onClick: onShare }, '生成分享卡')
    ),
    h(
      'div',
      { class: 'action-row' },
      h('button', { class: 'text-link', type: 'button', onClick: onMethod }, '看看这张画像是怎么算出来的'),
      h('button', { class: 'text-link', type: 'button', onClick: onHome }, '回到封面')
    )
  );

  return h('section', { class: 'result' }, hero, meta, quality, profile, reading, scenes, evidence, relations, aux, extras, end);
}

export function renderMethod({ onBack }) {
  const dimList = h(
    'ul',
    {},
    ...DIMS.map((dim) => h('li', {}, h('strong', {}, dim.name), `：${dim.lexicon}`))
  );

  return h(
    'section',
    { class: 'method' },
    h('p', { class: 'eyebrow' }, 'METHOD / 方法与边界'),
    h('h1', {}, '这张画像，是怎么算出来的'),
    h(
      'p',
      { class: 'method-lede' },
      '它不测「你是什么人」，只测这一次作答里，你更常调用哪几种情感投入方式。' +
        '十二个维度分开计分，不是十二选一；主人设是这次最高的那一维，辅助人设是第二高的那一维。'
    ),
    h(
      'div',
      { class: 'prose' },
      h('h2', {}, '它不是类型学'),
      h(
        'p',
        {},
        '十二系不是把所有人分成十二个盒子。每个人身上都有十二个维度，只是高低不同。' +
          '你可以在「重力系」很高的时候，同时有不错的「浮力系」和「清醒系」；也可以在两套系统之间来回切换。'
      ),
      h('h2', {}, '为什么用 72 条自评'),
      h(
        'p',
        {},
        '旧版用「四选一」的迫选情境。迫选要求你在四个不同维度里挑一个，适合制造类型感，' +
          '但它测的是相对优先，不是每个维度各自的强度；选项之间的社会赞许度也很难完全拉平。' +
          '新版改成 72 条独立自评：每条只问一个具体反应，用 5 点符合度回答，十二个维度分开计分，' +
          '不再逼你在「靠近」和「退后」之间二选一。'
      ),
      h(
        'p',
        {},
        '每维 6 条，其中 4 条正向、2 条反向。反向题用来检查作答一致性，也减少「一路选很像」的默认倾向；' +
          '它不单独构成一个新的维度。题目按维度轮转，每页 6 条，避免一页全是同一种问法。'
      ),
      h(
        'p',
        {},
        '最后 3 道是场外题：此刻状态、关系天气、你现在最想要什么。它们不计分，只作为画像的注脚，' +
          '避免把一段关系的复杂处境压成十二个数字。'
      ),
      h('h2', {}, '分数怎么算'),
      h(
        'ul',
        {},
        h('li', {}, '每题 1–5 分；反向题按 6 − 原分计入。'),
        h('li', {}, '维度得分 = 该维 6 条题的键控均值（1–5）换算成 0–100：((均值 − 1) ÷ 4) × 100。'),
        h('li', {}, '前二名差距 ≤ 5 分时标为「双主设」；同分时按均值、再按固定维度顺序决定先后。'),
        h('li', {}, '两个维度同时 ≥ 75 会点亮隐藏组合：锚、风、潮汐，按优先级只显示一个。')
      ),
      h('h2', {}, '清晰度和作答一致性'),
      h(
        'p',
        {},
        '清晰度 = 最高分相对十二维平均分的集中程度，只描述「这次答案有多集中」。' +
          '它不是人群百分位，不是信度，也不是「你有多了解自己」。低清晰度不代表结果无效，' +
          '可能只是你这次在多个维度之间都比较平均。'
      ),
      h(
        'p',
        {},
        '作答一致性 = 反向题与同维其余题目的平均差，换算成 0–100。它只用来提示这次回答是否自相矛盾，' +
          '不是信度系数，也不是效度证明。若它很低，结果页会建议你放一放再测；这不等于你有问题。'
      ),
      h('h2', {}, '十二个维度'),
      dimList,
      h('h2', {}, '它不做什么'),
      h(
        'ul',
        {},
        h('li', {}, '不做人群比较，不显示「超过百分之多少的人」。'),
        h('li', {}, '不声称常模、信度、效度或临床诊断能力。'),
        h('li', {}, '不把低能量、敏感、需要靠近病理化，也不把任何一种方式写成「更成熟」。'),
        h('li', {}, '不替代心理咨询、医疗建议或现实中的沟通。')
      ),
      h('h2', {}, '已知限制'),
      h(
        'p',
        {},
        '这套题按公开的问卷设计原则写：一题只问一件事、避免诱导和双重否定、正反向题混排、' +
          '用具体行为而不是抽象标签。但它还没有经过大样本施测、因素分析和常模建立，' +
          '所以不能把分数当成“准确率”或临床结论；它更适合当一面结构化的镜子。'
      ),
      h('h2', {}, '隐私'),
      h(
        'p',
        {},
        '所有计算都在你的浏览器里完成，答案不会上传到服务器。页面使用本地存储保存进度，' +
          '刷新或关掉页面后还能接着做；你也可以随时重新测一次覆盖它。'
      ),
      h(
        'p',
        { class: 'note' },
        '自评问卷有天然限制：它测的是你此刻愿意怎么说、怎么选，不是旁观者看到的你，也不是你在所有关系里的固定表现。' +
          '同一套题在不同阶段可能给出不同分布，这很正常。'
      )
    ),
    h(
      'div',
      { class: 'action-row' },
      h('button', { class: 'btn', type: 'button', onClick: onBack }, '回到测评'),
      h('button', { class: 'text-link', type: 'button', onClick: onBack }, '回到封面')
    )
  );
}
