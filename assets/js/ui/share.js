// 分享卡：Canvas 现场绘制，不依赖截图库、不请求网络。
import { DIMS, DIM_BY_CODE } from '../data/dims.js';

const W = 1080;
const H = 1440;
const PAPER = '#f4f0e8';
const INK = '#1c1a17';
const MUTED = '#635d52';
const FAINT = '#6f685c';
const LINE = '#d9d0bf';
const SERIF = '"Songti SC", "Source Han Serif SC", "SimSun", Georgia, serif';
const SANS = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
const MONO = 'Consolas, "SFMono-Regular", monospace';

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth) {
  const chars = Array.from(text);
  const lines = [];
  let current = '';
  for (const char of chars) {
    const next = current + char;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = char;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawOrbit(ctx, result, cx, cy, radius) {
  const byCode = Object.fromEntries(result.ranked.map((item) => [item.code, item.score]));
  const primary = result.primary.code;

  ctx.save();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1;
  for (const ratio of [0.33, 0.66, 1]) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * ratio, 0, Math.PI * 2);
    ctx.stroke();
  }

  const points = DIMS.map((dim, index) => {
    const angle = (-90 + index * 30) * (Math.PI / 180);
    const score = byCode[dim.code] ?? 1;
    const r = radius * (0.18 + (score / 100) * 0.82);
    return {
      dim,
      angle,
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      outerX: cx + Math.cos(angle) * radius,
      outerY: cy + Math.sin(angle) * radius,
    };
  });

  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
  ctx.fillStyle = `${DIM_BY_CODE[primary]?.color ?? '#5a4a7a'}1f`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(28, 26, 23, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  for (const point of points) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(point.outerX, point.outerY);
    ctx.strokeStyle = 'rgba(217, 208, 191, 0.55)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(point.x, point.y, point.dim.code === primary ? 5 : 3.4, 0, Math.PI * 2);
    ctx.fillStyle = point.dim.color;
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawShareCard(result) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const dim = DIM_BY_CODE[result.primary.code];
  const second = DIM_BY_CODE[result.secondary.code];

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // 细边框
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1;
  ctx.strokeRect(48.5, 48.5, W - 97, H - 97);

  // 纸张颗粒：用低对比度细点，避免纯色发空
  ctx.save();
  ctx.fillStyle = 'rgba(28, 26, 23, 0.035)';
  for (let i = 0; i < 420; i += 1) {
    const x = (i * 97.3) % (W - 120) + 60;
    const y = (i * 53.7) % (H - 120) + 60;
    ctx.fillRect(x, y, 1.1, 1.1);
  }
  ctx.restore();

  // 页眉
  ctx.fillStyle = INK;
  ctx.font = `600 24px ${SERIF}`;
  ctx.textAlign = 'left';
  ctx.fillText('十二系 · 情感投入测评', 88, 120);
  ctx.fillStyle = FAINT;
  ctx.font = `15px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText('SELF-EXPLORATION / 12 DIMENSIONS', W - 88, 120);

  ctx.strokeStyle = LINE;
  ctx.beginPath();
  ctx.moveTo(88, 150);
  ctx.lineTo(W - 88, 150);
  ctx.stroke();

  // 背景巨字
  ctx.save();
  ctx.globalAlpha = 0.055;
  ctx.fillStyle = dim.color;
  ctx.font = `600 330px ${SERIF}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(dim.short.slice(0, 1), W - 90, 390);
  ctx.restore();

  // 主人设
  ctx.fillStyle = MUTED;
  ctx.font = `16px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(result.isDual ? 'DUAL PRIMARY / 并列主人设' : 'PRIMARY / 主人设', 88, 210);

  ctx.fillStyle = INK;
  ctx.font = `600 116px ${SERIF}`;
  ctx.fillText(dim.name, 82, 340);

  ctx.fillStyle = dim.color;
  ctx.font = `18px ${MONO}`;
  ctx.fillText(`${dim.en.toUpperCase()} / ${dim.keyword}`, 88, 383);

  ctx.fillStyle = INK;
  ctx.font = `34px ${SERIF}`;
  const lines = wrapLines(ctx, `「${dim.oneLiner}」`, 760);
  lines.slice(0, 4).forEach((line, index) => {
    ctx.fillText(line, 88, 458 + index * 54);
  });

  const lineBottom = 458 + Math.min(lines.length, 4) * 54;

  // 右侧小轨道图
  drawOrbit(ctx, result, 838, 360, 132);

  // 十二维
  const topY = Math.max(lineBottom + 62, 650);
  ctx.fillStyle = MUTED;
  ctx.font = `15px ${MONO}`;
  ctx.fillText('DISTRIBUTION / 十二维分布', 88, topY);

  const ranked = result.ranked;
  const columnWidth = 442;
  const rowHeight = 52;
  ranked.forEach((item, index) => {
    const col = index < 6 ? 0 : 1;
    const row = index % 6;
    const x = 88 + col * 504;
    const y = topY + 42 + row * rowHeight;
    const itemDim = DIM_BY_CODE[item.code];
    const isTop = item.code === result.primary.code;

    ctx.fillStyle = isTop ? INK : '#3a3630';
    ctx.font = `${isTop ? '600 ' : ''}20px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(itemDim.name, x, y + 17);

    const trackX = x + 104;
    const trackW = columnWidth - 148;
    ctx.fillStyle = '#e6ded0';
    roundRect(ctx, trackX, y + 7, trackW, 8, 4);
    ctx.fill();

    ctx.fillStyle = itemDim.color;
    roundRect(ctx, trackX, y + 7, Math.max(6, (trackW * item.score) / 100), 8, 4);
    ctx.fill();

    ctx.fillStyle = isTop ? INK : MUTED;
    ctx.font = `${isTop ? '600 ' : ''}16px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(item.score), x + columnWidth, y + 17);
  });

  // 下方信息
  const bottomY = topY + 42 + 6 * rowHeight + 42;
  ctx.strokeStyle = LINE;
  ctx.beginPath();
  ctx.moveTo(88, bottomY);
  ctx.lineTo(W - 88, bottomY);
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = `14px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('AUXILIARY / 辅助人设', 88, bottomY + 44);

  ctx.fillStyle = INK;
  ctx.font = `600 38px ${SERIF}`;
  ctx.fillText(second.name, 88, bottomY + 90);

  ctx.fillStyle = MUTED;
  ctx.font = `17px ${SANS}`;
  const supportLines = wrapLines(ctx, second.support, 540);
  supportLines.slice(0, 2).forEach((line, index) => {
    ctx.fillText(line, 88, bottomY + 124 + index * 27);
  });

  // 右侧：清晰度与组合
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = `14px ${MONO}`;
  ctx.fillText('CLARITY / 清晰度', W - 88, bottomY + 44);
  ctx.fillStyle = INK;
  ctx.font = `600 54px ${SERIF}`;
  ctx.fillText(`${result.clarity}%`, W - 88, bottomY + 98);

  if (result.combo) {
    ctx.fillStyle = dim.color;
    ctx.font = `600 20px ${SERIF}`;
    ctx.fillText(`隐藏组合 · ${result.combo.name}`, W - 88, bottomY + 138);
  } else {
    ctx.fillStyle = FAINT;
    ctx.font = `16px ${SANS}`;
    ctx.fillText('本次未触发隐藏组合', W - 88, bottomY + 134);
  }

  // 页脚
  ctx.textAlign = 'left';
  ctx.fillStyle = FAINT;
  ctx.font = `14px ${MONO}`;
  ctx.fillText('十二系 / 60 条自评 + 3 道场外题', 88, H - 96);
  ctx.textAlign = 'right';
  ctx.fillText('结果仅用于自我探索，不构成心理诊断', W - 88, H - 96);

  return canvas;
}

export function shareText(result) {
  const dim = DIM_BY_CODE[result.primary.code];
  const second = DIM_BY_CODE[result.secondary.code];
  const top = result.ranked.slice(0, 3).map((item) => DIM_BY_CODE[item.code].name).join(' / ');
  return [
    '十二系 · 情感投入测评',
    `我的主人设：${dim.name}（${dim.en}）`,
    `「${dim.oneLiner}」`,
    `辅助人设：${second.name}`,
    `清晰度：${result.clarity}%${result.combo ? ` · 隐藏组合「${result.combo.name}」` : ''}`,
    `最高三维：${top}`,
    '',
    '结果仅用于自我探索，不构成心理诊断。',
  ].join('\n');
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export async function shareResult(result) {
  const dim = DIM_BY_CODE[result.primary.code];
  const canvas = drawShareCard(result);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return 'failed';

  const filename = `十二系-${dim.name}.png`;
  const file = typeof File === 'function' ? new File([blob], filename, { type: 'image/png' }) : null;

  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: '十二系 · 情感投入测评',
        text: shareText(result),
      });
      return 'shared';
    } catch (error) {
      if (error && error.name === 'AbortError') return 'cancelled';
      // 分享失败就退回下载。
    }
  }

  downloadBlob(blob, filename);
  return 'downloaded';
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.append(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    textarea.remove();
    return ok;
  }
}
