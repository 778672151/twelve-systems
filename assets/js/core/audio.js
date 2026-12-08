// 极轻的界面音：默认关闭，首次点击开关后才创建 AudioContext。
let context = null;
let enabled = false;

function ensure() {
  if (!enabled) return null;
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(frequency, duration, { type = 'sine', gain = 0.035, delay = 0 } = {}) {
  const ctx = ensure();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const amp = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(amp);
  amp.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

export const audio = {
  get enabled() {
    return enabled;
  },
  setEnabled(value) {
    enabled = Boolean(value);
    if (enabled) ensure();
  },
  toggle() {
    enabled = !enabled;
    if (enabled) {
      ensure();
      tone(620, 0.08, { type: 'triangle', gain: 0.03 });
    }
    return enabled;
  },
  click() {
    tone(540, 0.045, { type: 'triangle', gain: 0.022 });
  },
  soft() {
    tone(320, 0.12, { type: 'sine', gain: 0.02 });
    tone(480, 0.14, { type: 'sine', gain: 0.012, delay: 0.05 });
  },
  rise() {
    tone(392, 0.16, { type: 'sine', gain: 0.022 });
    tone(523.25, 0.2, { type: 'sine', gain: 0.018, delay: 0.08 });
    tone(659.25, 0.26, { type: 'sine', gain: 0.014, delay: 0.16 });
  },
};
