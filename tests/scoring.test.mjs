import test from 'node:test';
import assert from 'node:assert/strict';

import { DIM_CODES } from '../assets/js/data/dims.js';
import {
  QUESTIONS,
  PAGES,
  PAGE_LABELS,
  EXTRAS,
  QUESTION_COUNT,
  LIKERT_LABELS,
  LIKERT_SHORT,
} from '../assets/js/data/questions.js';
import {
  computeScores,
  buildResult,
  consistencyOf,
  responseQuality,
  clarityOf,
  comboOf,
  SCORE_MAX,
} from '../assets/js/core/scoring.js';

const extras = () => EXTRAS.map((extra) => extra.options[0].id);

function neutralAnswers() {
  return new Array(QUESTIONS.length).fill(3);
}

function answersFor(code, direct = 5, reverse = 1) {
  return QUESTIONS.map((question) => {
    if (question.dim !== code) return 3;
    return question.reverse ? reverse : direct;
  });
}

function answersForMany(codes, direct = 5, reverse = 1) {
  return QUESTIONS.map((question) => {
    if (!codes.includes(question.dim)) return 3;
    return question.reverse ? reverse : direct;
  });
}

test('题库是 72 条，分成 12 页，每页 6 条且覆盖 6 个不同维度', () => {
  assert.equal(QUESTION_COUNT, 72);
  assert.equal(QUESTIONS.length, 72);
  assert.equal(PAGES.length, 12);
  assert.equal(PAGE_LABELS.length, 12);
  for (const page of PAGES) {
    assert.equal(page.length, 6);
    assert.equal(new Set(page.map((question) => question.dim)).size, 6);
  }
});

test('每个维度恰好 6 条，其中 2 条反向题', () => {
  assert.equal(DIM_CODES.length, 12);
  for (const code of DIM_CODES) {
    const items = QUESTIONS.filter((question) => question.dim === code);
    assert.equal(items.length, 6, code);
    assert.equal(items.filter((question) => question.reverse).length, 2, code);
  }
  assert.equal(QUESTIONS.filter((question) => question.reverse).length, 24);
});

test('反向题不在同一维连续出现', () => {
  for (const code of DIM_CODES) {
    const indexes = QUESTIONS
      .map((question, index) => ({ question, index }))
      .filter(({ question }) => question.dim === code && question.reverse)
      .map(({ index }) => index);
    assert.equal(indexes.length, 2, code);
    assert.ok(Math.abs(indexes[0] - indexes[1]) > 1, code);
  }
});

test('题目 id 唯一，且题干不直接出现维度名', () => {
  assert.equal(new Set(QUESTIONS.map((question) => question.id)).size, QUESTIONS.length);
  for (const question of QUESTIONS) {
    assert.ok(question.text.length >= 8, question.id);
    assert.ok(!/重力系|浮力系|电波系|深海系|月系|地系|郁娇系|傲沉系|清醒系|守护系|依赖系|轻浮系/.test(question.text), question.id);
    assert.ok(!/总是|从不|应该|所有人/.test(question.text), question.id);
  }
});

test('5 点量表标签完整，长标签与短标签一一对应', () => {
  assert.equal(LIKERT_LABELS.length, 5);
  assert.equal(LIKERT_SHORT.length, 5);
  assert.deepEqual(LIKERT_LABELS, ['完全不像我', '不太像我', '说不好', '比较像我', '非常像我']);
});

test('场外题 3 道，每题 4 个不重复选项', () => {
  assert.equal(EXTRAS.length, 3);
  for (const extra of EXTRAS) {
    assert.equal(extra.options.length, 4);
    assert.equal(new Set(extra.options.map((option) => option.id)).size, 4);
    assert.equal(new Set(extra.options.map((option) => option.text)).size, 4);
  }
});

test('全选“说不好”时，十二维都是 50 分', () => {
  const scores = computeScores(neutralAnswers());
  for (const code of DIM_CODES) {
    assert.equal(scores[code].score, 50, code);
    assert.equal(scores[code].mean, 3);
    assert.equal(scores[code].answered, 6);
    assert.equal(scores[code].total, 6);
  }
});

test('反向题按 6 − 原分计入，正向 4 / 反向 2 得 75', () => {
  const scores = computeScores(answersFor('gravity', 4, 2));
  assert.equal(scores.gravity.score, 75);
  assert.equal(scores.gravity.mean, 4);

  const high = computeScores(answersFor('gravity', 5, 1));
  assert.equal(high.gravity.score, 100);

  const low = computeScores(answersFor('gravity', 1, 5));
  assert.equal(low.gravity.score, 0);
});

test('十二个维度都可达 100，且成为唯一最高维', () => {
  for (const code of DIM_CODES) {
    const result = buildResult(answersFor(code), extras());
    assert.equal(result.scores[code].score, SCORE_MAX, code);
    assert.equal(result.primary.code, code, code);
    assert.ok(result.primary.evidence.length <= 3);
    assert.ok(result.primary.evidence.length >= 1);
  }
});

test('全选中间值时清晰度为 0，单维拉满时为 100', () => {
  const neutral = computeScores(neutralAnswers());
  assert.equal(clarityOf(neutral, 50), 0);

  const concentrated = computeScores(answersFor('gravity'));
  assert.equal(clarityOf(concentrated, 100), 100);
});

test('前二名同分时标为双主设，并按固定维度顺序稳定排序', () => {
  const result = buildResult(answersForMany(['gravity', 'guard']), extras());
  assert.equal(result.primary.score, result.secondary.score);
  assert.equal(result.isDual, true);
  assert.equal(result.gap, 0);
  assert.equal(result.primary.code, 'gravity');
  assert.equal(result.secondary.code, 'guard');
});

test('两条反向题都参与一致性计算，矛盾越多分越低', () => {
  const consistent = buildResult(answersForMany(['gravity', 'guard'], 5, 1), extras());
  assert.equal(consistent.consistency, 100);

  const contradiction = QUESTIONS.map((question) => {
    if (question.dim !== 'gravity') return 3;
    return 5;
  });
  const inconsistent = consistencyOf(contradiction);
  assert.ok(inconsistent < 100);
  assert.ok(inconsistent >= 0);
});

test('整列同选会触发直选提示，中间选项过多会触发中间提示', () => {
  assert.equal(responseQuality(new Array(72).fill(5)).level, 'watch');
  assert.ok(responseQuality(new Array(72).fill(5)).flags.includes('straight'));
  assert.ok(responseQuality(new Array(72).fill(3)).flags.includes('neutral'));
  assert.equal(responseQuality(Array.from({ length: 72 }, (_, index) => (index % 2 ? 1 : 5))).level, 'ok');
});

test('隐藏组合按锚 → 风 → 潮汐的优先级触发', () => {
  const anchor = comboOf(computeScores(answersForMany(['gravity', 'guard'])));
  assert.equal(anchor.id, 'anchor');

  const wind = comboOf(computeScores(answersForMany(['sober', 'buoyancy'])));
  assert.equal(wind.id, 'wind');

  const tide = comboOf(computeScores(answersForMany(['yujiao', 'aoshen'])));
  assert.equal(tide.id, 'tide');

  const all = comboOf(
    computeScores(answersForMany(['gravity', 'guard', 'sober', 'buoyancy', 'yujiao', 'aoshen']))
  );
  assert.equal(all.id, 'anchor');
});

test('结果能带出场外三问，且证据来自正向陈述', () => {
  const result = buildResult(answersFor('moon'), extras());
  assert.ok(result.extras.state);
  assert.ok(result.extras.weather);
  assert.ok(result.extras.wish);
  assert.equal(result.extras.state.label, '向光');
  assert.ok(result.primary.evidence.every((item) => item.response === '非常像我'));
});

test('空作答不会崩溃，分数停在下限', () => {
  const scores = computeScores([]);
  for (const code of DIM_CODES) {
    assert.equal(scores[code].score, 0);
    assert.equal(scores[code].answered, 0);
  }
  assert.equal(buildResult([], []).consistency, null);
});
