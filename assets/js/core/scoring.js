// 计分与画像：纯函数，不依赖 DOM，便于 Node 直接测试。
// 72 条 5 点李克特：每维 6 条（4 正 + 2 反），得分 = 该维题目键控均值换算为 0–100。

import { DIM_CODES, DIM_BY_CODE } from '../data/dims.js';
import { QUESTIONS, EXTRAS, LIKERT_LABELS } from '../data/questions.js';

export const SCORE_MIN = 0;
export const SCORE_MAX = 100;
export const COMBO_THRESHOLD = 75;
export const DUAL_GAP = 5;
export const LIKERT_MIN = 1;
export const LIKERT_MAX = 5;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const isValidResponse = (value) =>
  Number.isInteger(value) && value >= LIKERT_MIN && value <= LIKERT_MAX;

export function emptyScores() {
  const scores = {};
  for (const code of DIM_CODES) {
    scores[code] = {
      code,
      score: 0,
      mean: 0,
      answered: 0,
      total: 0,
      evidence: [],
    };
  }
  return scores;
}

/**
 * @param {number[]} answers 长度为 72 的 1–5 数组；未答为 null/undefined。
 * @returns {Record<string, {code:string, score:number, mean:number, answered:number, total:number, evidence:Array}>}
 */
export function computeScores(answers = []) {
  const scores = emptyScores();
  const pools = Object.fromEntries(DIM_CODES.map((code) => [code, []]));
  const sums = Object.fromEntries(DIM_CODES.map((code) => [code, 0]));

  for (let index = 0; index < QUESTIONS.length; index += 1) {
    const question = QUESTIONS[index];
    const dim = scores[question.dim];
    if (!dim) continue;
    dim.total += 1;

    const raw = answers[index];
    if (!isValidResponse(raw)) continue;

    const keyed = question.reverse ? LIKERT_MAX + LIKERT_MIN - raw : raw;
    dim.answered += 1;
    sums[question.dim] += keyed;

    // 证据只取正向题，避免把「我不太像」误读成支持高维度的句子。
    if (!question.reverse) {
      pools[question.dim].push({
        questionId: question.id,
        text: question.text,
        value: raw,
        response: LIKERT_LABELS[raw - 1],
      });
    }
  }

  for (const code of DIM_CODES) {
    const dim = scores[code];
    dim.mean = dim.answered > 0 ? sums[code] / dim.answered : 0;
    const percent = dim.answered > 0 ? ((dim.mean - LIKERT_MIN) / (LIKERT_MAX - LIKERT_MIN)) * 100 : 0;
    dim.score = clamp(Math.round(percent), SCORE_MIN, SCORE_MAX);

    dim.evidence = pools[code]
      .slice()
      .sort((a, b) => b.value - a.value || QUESTIONS.findIndex((q) => q.id === a.questionId) - QUESTIONS.findIndex((q) => q.id === b.questionId))
      .slice(0, 3);
  }

  return scores;
}

export function rankDims(scores) {
  return DIM_CODES.map((code) => scores[code]).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.mean !== a.mean) return b.mean - a.mean;
    return DIM_CODES.indexOf(a.code) - DIM_CODES.indexOf(b.code);
  });
}

export function clarityOf(scores, topScore) {
  const values = DIM_CODES.map((code) => scores[code].score);
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (topScore >= SCORE_MAX) return 100;
  if (SCORE_MAX - mean <= 0) return 0;
  const raw = ((topScore - mean) / (SCORE_MAX - mean)) * 100;
  return clamp(Math.round(raw), 0, 100);
}

/**
 * 反向题与同维其余题目的平均差，换算成 0–100 的“作答一致性”。
 * 它不是信度系数，只用于提示这次作答是否自相矛盾。
 */
export function consistencyOf(answers = []) {
  const diffs = [];

  for (const code of DIM_CODES) {
    const direct = [];
    const reverseKeyed = [];

    for (let index = 0; index < QUESTIONS.length; index += 1) {
      const question = QUESTIONS[index];
      if (question.dim !== code) continue;
      const raw = answers[index];
      if (!isValidResponse(raw)) continue;
      if (question.reverse) reverseKeyed.push(LIKERT_MAX + LIKERT_MIN - raw);
      else direct.push(raw);
    }

    if (reverseKeyed.length > 0 && direct.length > 0) {
      const directMean = direct.reduce((sum, value) => sum + value, 0) / direct.length;
      for (const value of reverseKeyed) diffs.push(Math.abs(value - directMean));
    }
  }

  if (diffs.length === 0) return null;
  const averageDiff = diffs.reduce((sum, value) => sum + value, 0) / diffs.length;
  return clamp(Math.round(100 - (averageDiff / (LIKERT_MAX - LIKERT_MIN)) * 100), 0, 100);
}

/**
 * 只做温和的作答质量提示，不冒充效度量表。
 */
export function responseQuality(answers = []) {
  const values = answers.filter(isValidResponse);
  if (values.length < 30) {
    return { level: 'unknown', flags: [], text: '作答数量不足，暂不判断。' };
  }

  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  const maxCount = Math.max(...counts.values());
  const neutralCount = counts.get(3) || 0;
  const straightLine = maxCount / values.length;
  const neutralShare = neutralCount / values.length;
  const flags = [];

  if (straightLine >= 0.8) flags.push('straight');
  if (neutralShare >= 0.6) flags.push('neutral');

  if (flags.includes('straight')) {
    return {
      level: 'watch',
      flags,
      text: '这次答案里有大量相同选项，维度之间的差别可能被压低。可以重测一次，或先放一放再回来。',
    };
  }

  if (flags.includes('neutral')) {
    return {
      level: 'watch',
      flags,
      text: '这次中间选项较多，画像可能会偏平。若你确实还在观望，这个结果也可以只当作一张暂时的草图。',
    };
  }

  return { level: 'ok', flags, text: '作答分布较分散，没有明显的整列同选。' };
}

const COMBO_RULES = [
  {
    id: 'anchor',
    name: '锚',
    line: '你把照顾当成承诺的证据：爱不是说出来，是替对方把事接住。',
    test: (s) => s.gravity.score >= COMBO_THRESHOLD && s.guard.score >= COMBO_THRESHOLD,
  },
  {
    id: 'wind',
    name: '风',
    line: '你能靠近，也能在风里站直：关系是并肩，不是谁把谁背走。',
    test: (s) => s.sober.score >= COMBO_THRESHOLD && s.buoyancy.score >= COMBO_THRESHOLD,
  },
  {
    id: 'tide',
    name: '潮汐',
    line: '嘴上说没事，心里已经涨潮：你的在意比说出口的多得多。',
    test: (s) => s.yujiao.score >= COMBO_THRESHOLD && s.aoshen.score >= COMBO_THRESHOLD,
  },
];

export function comboOf(scores) {
  return COMBO_RULES.find((rule) => rule.test(scores)) || null;
}

const EXTRA_LABELS = {
  state: {
    approach: '向光',
    confirm: '确认中',
    retreat: '退潮',
    self: '自转',
  },
  weather: {
    rain: '小雨',
    clear: '晴天',
    fog: '起雾',
    wind: '有风',
  },
  wish: {
    words: '说清楚',
    deeds: '做出来',
    space: '给空间',
    company: '陪着我',
  },
};

/**
 * @param {number[]} answers 72 个 1–5 的作答
 * @param {string[]} extraAnswers 3 个场外选项 id
 */
export function buildResult(answers = [], extraAnswers = []) {
  const scores = computeScores(answers);
  const ranked = rankDims(scores);
  const primary = ranked[0];
  const secondary = ranked[1];
  const isDual = primary.score - secondary.score <= DUAL_GAP;
  const clarity = clarityOf(scores, primary.score);
  const combo = comboOf(scores);
  const consistency = consistencyOf(answers);
  const quality = responseQuality(answers);

  const extras = {};
  for (let index = 0; index < EXTRAS.length; index += 1) {
    const extra = EXTRAS[index];
    const answerId = extraAnswers[index];
    const option = extra.options.find((item) => item.id === answerId) || null;
    extras[extra.type] = option
      ? { value: option.value, label: EXTRA_LABELS[extra.type][option.value], text: option.text }
      : null;
  }

  return {
    answers: [...answers],
    extraAnswers: [...extraAnswers],
    scores,
    ranked,
    primary,
    secondary,
    isDual,
    gap: primary.score - secondary.score,
    clarity,
    consistency,
    quality,
    combo,
    extras,
    timeline: buildTimeline(scores),
  };
}

// 把 12 维画成一张可以讲的故事线：从最高到最低，找出最明显的三段落差。
export function buildTimeline(scores) {
  const ranked = rankDims(scores);
  const top = ranked.slice(0, 4);
  const middle = ranked.slice(4, 8);
  const bottom = ranked.slice(8, 12);
  const describe = (items) => items.map((item) => DIM_BY_CODE[item.code].name).join('、');
  return [
    { id: 'high', label: '最常调用的', dims: top, text: describe(top) },
    { id: 'mid', label: '偶尔出现的', dims: middle, text: describe(middle) },
    { id: 'low', label: '最少动用的', dims: bottom, text: describe(bottom) },
  ];
}

export function scorePower(score) {
  return clamp(score, SCORE_MIN, SCORE_MAX);
}
