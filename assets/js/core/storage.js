// 本地存档：刷新、返回都能接上；localStorage 不可用时退化为内存。
import { QUESTION_COUNT, EXTRAS, TOTAL_STEPS } from '../data/questions.js';

const KEY = 'twelve-systems:v2';
let memory = null;

function readRaw() {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return memory;
  }
}

export function loadState() {
  const data = readRaw();
  if (!data || !Array.isArray(data.answers) || data.answers.length !== QUESTION_COUNT) return null;
  if (!Array.isArray(data.extras) || data.extras.length !== EXTRAS.length) return null;
  return {
    answers: data.answers,
    extras: data.extras,
    step: Number.isInteger(data.step) ? Math.min(TOTAL_STEPS - 1, Math.max(0, data.step)) : 0,
    screen: typeof data.screen === 'string' ? data.screen : 'quiz',
    updatedAt: data.updatedAt ?? null,
  };
}

export function saveState(state) {
  const data = {
    answers: state.answers,
    extras: state.extras,
    step: state.step,
    screen: state.screen,
    updatedAt: new Date().toISOString(),
  };
  memory = data;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // 无痕模式 / file:// 限制：内存里仍然可用。
  }
  return data;
}

export function clearState() {
  memory = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
