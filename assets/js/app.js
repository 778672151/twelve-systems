import { h, clear } from './ui/dom.js';
import { renderLanding, renderQuiz, renderResult, renderMethod } from './ui/views.js';
import {
  PAGES,
  PAGE_SIZE,
  PAGE_LABELS,
  EXTRAS,
  QUESTIONS,
  QUESTION_COUNT,
  TOTAL_STEPS,
} from './data/questions.js';
import { buildResult } from './core/scoring.js';
import { loadState, saveState, clearState } from './core/storage.js';
import { audio } from './core/audio.js';
import { theme } from './core/theme.js';
import { shareResult, copyText, shareText } from './ui/share.js';

const app = document.getElementById('app');
const topbar = document.getElementById('topbar');

const isValid = (value) => Number.isInteger(value) && value >= 1 && value <= 5;

const saved = loadState();
const state = {
  answers:
    Array.isArray(saved?.answers) && saved.answers.length === QUESTION_COUNT
      ? saved.answers
      : new Array(QUESTION_COUNT).fill(null),
  extras:
    Array.isArray(saved?.extras) && saved.extras.length === EXTRAS.length
      ? saved.extras
      : new Array(EXTRAS.length).fill(null),
  step: Number.isInteger(saved?.step) && saved.step >= 0 && saved.step < TOTAL_STEPS ? saved.step : 0,
  result: null,
  locked: false,
  toastTimer: null,
};

let toast = null;

function showToast(message) {
  if (!toast) {
    toast = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2400);
}

function hasAnswers() {
  return state.answers.some((value) => value !== null) || state.extras.some(Boolean);
}

function pageAnswered(pageIndex) {
  const start = pageIndex * PAGE_SIZE;
  const page = PAGES[pageIndex];
  if (!page) return false;
  return page.every((question, offset) => isValid(state.answers[start + offset]));
}

function allAnswered() {
  return state.answers.every(isValid) && state.extras.every(Boolean);
}

function currentScreen() {
  if (location.hash === '#/method') return 'method';
  if (location.hash === '#/r') return 'result';
  if (location.hash === '#/q') return 'quiz';
  return 'landing';
}

function go(screen) {
  const hash = { landing: '#/', quiz: '#/q', result: '#/r', method: '#/method' }[screen];
  if (location.hash !== hash) location.hash = hash;
  render();
}

function saveProgress(screen = 'quiz') {
  saveState({
    answers: state.answers,
    extras: state.extras,
    step: state.step,
    screen,
  });
}

function startFresh() {
  state.answers = new Array(QUESTION_COUNT).fill(null);
  state.extras = new Array(EXTRAS.length).fill(null);
  state.step = 0;
  state.result = null;
  state.locked = false;
  clearState();
  saveProgress('quiz');
  go('quiz');
  window.scrollTo(0, 0);
}

function finish() {
  state.result = buildResult(state.answers, state.extras);
  state.locked = false;
  saveProgress('result');
  audio.rise();
  go('result');
  window.scrollTo(0, 0);
}

function chooseLikert(questionIndex, value) {
  if (state.locked) return;
  const question = QUESTIONS[questionIndex];
  if (!question || !isValid(value)) return;
  state.answers[questionIndex] = value;
  audio.click();
  saveProgress('quiz');
  render();
}

function chooseExtra(optionId) {
  if (state.locked) return;
  const extraIndex = state.step - PAGES.length;
  const extra = EXTRAS[extraIndex];
  if (!extra) return;
  const option = extra.options.find((item) => item.id === optionId);
  if (!option) return;

  state.extras[extraIndex] = optionId;
  audio.click();
  saveProgress('quiz');

  if (extraIndex >= EXTRAS.length - 1) {
    finish();
    return;
  }

  state.locked = true;
  render();
  window.setTimeout(() => {
    state.step += 1;
    state.locked = false;
    saveProgress('quiz');
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, 220);
}

function nextStep() {
  if (state.locked) return;
  if (state.step < PAGES.length && !pageAnswered(state.step)) {
    const start = state.step * PAGE_SIZE;
    const page = PAGES[state.step];
    const missing = page.filter((question, offset) => !isValid(state.answers[start + offset])).length;
    showToast(`还有 ${missing} 条没选，选完再继续`);
    return;
  }

  if (state.step >= TOTAL_STEPS - 1) {
    finish();
    return;
  }

  state.step += 1;
  saveProgress('quiz');
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function back() {
  if (state.locked || state.step <= 0) return;
  state.step -= 1;
  saveProgress('quiz');
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function resume() {
  if (allAnswered()) {
    state.result = buildResult(state.answers, state.extras);
    go('result');
    return;
  }
  go('quiz');
}

function home() {
  go('landing');
}

function method() {
  go('method');
}

function renderTopbar() {
  clear(topbar);
  const screen = currentScreen();
  const soundLabel = audio.enabled ? '声音 开' : '声音 关';

  const brand = h(
    'button',
    { class: 'brand', type: 'button', onClick: home, 'aria-label': '十二系 · 回到封面' },
    h('span', { class: 'brand-mark', 'aria-hidden': 'true' }, '12'),
    h(
      'span',
      { class: 'brand-text' },
      h('strong', {}, '十二系'),
      h('span', {}, 'EMOTIONAL INVESTMENT')
    )
  );

  const actions = h(
    'div',
    { class: 'topbar-actions' },
    h('button', { class: 'text-btn', type: 'button', onClick: method }, '方法'),
    h(
      'button',
      {
        class: 'text-btn',
        type: 'button',
        'aria-pressed': theme.current === 'dark' ? 'true' : 'false',
        onClick: () => {
          const next = theme.toggle();
          renderTopbar();
          showToast(next === 'dark' ? '已切到夜间' : '已切到日间');
        },
      },
      theme.current === 'dark' ? '夜间' : '日间'
    ),
    h(
      'button',
      {
        class: 'text-btn',
        type: 'button',
        'aria-pressed': audio.enabled ? 'true' : 'false',
        onClick: () => {
          const enabled = audio.toggle();
          renderTopbar();
          showToast(enabled ? '声音已打开' : '声音已关闭');
        },
      },
      soundLabel
    ),
    screen === 'quiz' ? h('button', { class: 'text-btn', type: 'button', onClick: home }, '退出') : null
  );

  topbar.append(h('div', { class: 'topbar-inner' }, brand, actions));
}

function render() {
  renderTopbar();
  const screen = currentScreen();

  if (screen === 'method') {
    clear(app);
    app.append(renderMethod({ onBack: () => go(state.result ? 'result' : 'landing') }));
    app.focus({ preventScroll: true });
    return;
  }

  if (screen === 'result') {
    if (!allAnswered()) {
      go('landing');
      return;
    }
    state.result = state.result ?? buildResult(state.answers, state.extras);
    clear(app);
    app.append(
      renderResult({
        result: state.result,
        onShare: async () => {
          const status = await shareResult(state.result);
          if (status === 'downloaded') showToast('分享卡已保存为 PNG');
          else if (status === 'shared') showToast('已打开系统分享');
          else if (status === 'cancelled') showToast('已取消分享');
          else showToast('分享卡生成失败，请重试');
        },
        onCopy: async () => {
          const ok = await copyText(shareText(state.result));
          showToast(ok ? '结果文字已复制' : '复制失败，请手动选择文字');
        },
        onRetake: startFresh,
        onHome: home,
        onMethod: method,
      })
    );
    app.focus({ preventScroll: true });
    return;
  }

  if (screen === 'quiz') {
    if (state.step < 0 || state.step >= TOTAL_STEPS) state.step = 0;
    const isExtra = state.step >= PAGES.length;
    const extraIndex = state.step - PAGES.length;
    const extra = isExtra ? EXTRAS[extraIndex] : null;
    const page = isExtra ? [] : PAGES[state.step];

    clear(app);
    app.append(
      renderQuiz({
        step: state.step,
        totalSteps: TOTAL_STEPS,
        pageIndex: isExtra ? PAGES.length - 1 : state.step,
        page,
        pageStart: state.step * PAGE_SIZE,
        pageLabel: isExtra ? '最后三问' : PAGE_LABELS[state.step] || '',
        answers: state.answers,
        extra,
        extraAnswers: state.extras,
        locked: state.locked,
        onLikert: chooseLikert,
        onExtra: chooseExtra,
        onNext: nextStep,
        onBack: back,
      })
    );
    app.focus({ preventScroll: true });
    return;
  }

  clear(app);
  app.append(
    renderLanding({
      hasSaved: hasAnswers(),
      onStart: startFresh,
      onResume: resume,
      onMethod: method,
    })
  );
  app.focus({ preventScroll: true });
}

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (currentScreen() !== 'quiz') return;

  const isExtra = state.step >= PAGES.length;

  if (isExtra) {
    if (event.key >= '1' && event.key <= '4') {
      const extra = EXTRAS[state.step - PAGES.length];
      const option = extra?.options[Number(event.key) - 1];
      if (option) {
        event.preventDefault();
        chooseExtra(option.id);
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      back();
    }
    return;
  }

  if (event.key >= '1' && event.key <= '5') {
    const page = PAGES[state.step];
    const start = state.step * PAGE_SIZE;
    const offset = page.findIndex((question, index) => !isValid(state.answers[start + index]));
    if (offset >= 0) {
      event.preventDefault();
      chooseLikert(start + offset, Number(event.key));
    }
    return;
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    back();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    nextStep();
  }
});

window.addEventListener('hashchange', render);
window.addEventListener(
  'scroll',
  () => {
    topbar.classList.toggle('is-scrolled', window.scrollY > 8);
  },
  { passive: true }
);

// 首次进入：hash 优先，其次恢复上次进度。
if (location.hash === '#/r' && allAnswered()) {
  state.result = buildResult(state.answers, state.extras);
}
render();
