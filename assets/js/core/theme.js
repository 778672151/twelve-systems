// 主题：跟随系统 / 手动切换，持久化到 localStorage。
const KEY = 'twelve-systems:theme';

function read() {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function write(value) {
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // 无痕模式 / file:// 限制：本次会话内仍然生效。
  }
}

function systemPrefersDark() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolve() {
  const saved = read();
  if (saved === 'dark' || saved === 'light') return saved;
  return systemPrefersDark() ? 'dark' : 'light';
}

function paint(theme) {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#16151a' : '#f4f0e8');
}

let current = resolve();
paint(current);

export const theme = {
  get current() {
    return current;
  },
  toggle() {
    current = current === 'dark' ? 'light' : 'dark';
    write(current);
    paint(current);
    return current;
  },
};
