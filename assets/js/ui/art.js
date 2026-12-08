// 全部图形都用 SVG / CSS 生成，不依赖外部图片。
import { DIMS } from '../data/dims.js';
import { escapeHtml } from './dom.js';

// 封面上的形态示意：只表达「十二种形状」，不是任何人的结果。
const PRESET_HEIGHTS = {
  gravity: 88,
  buoyancy: 54,
  radio: 72,
  deepsea: 46,
  moon: 94,
  earth: 64,
  yujiao: 68,
  aoshen: 56,
  sober: 78,
  guard: 84,
  reliant: 50,
  light: 66,
};

const polar = (cx, cy, r, angle) => [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];

/**
 * 封面主视觉：十二系罗盘。12 根辐条从圆心向外，长度只表示「形状不同」，
 * 不代表任何人的得分。标签放在 HTML 覆盖层里，字号不随 SVG 缩放。
 */
export function compassArt() {
  const size = 400;
  const c = size / 2;
  const inner = 44;
  const span = 76;

  const rings = [40, 80, 120]
    .map(
      (r) =>
        `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line)" stroke-width="0.8" stroke-dasharray="2 5" />`
    )
    .join('');

  const spokes = DIMS.map((dim, index) => {
    const angle = (-90 + index * 30) * (Math.PI / 180);
    const h = PRESET_HEIGHTS[dim.code] ?? 50;
    const r1 = inner + (h / 100) * span;
    const [x0, y0] = polar(c, c, inner, angle);
    const [x1, y1] = polar(c, c, r1, angle);
    const [tx0, ty0] = polar(c, c, 120, angle);
    const [tx1, ty1] = polar(c, c, 127, angle);
    const delay = index * 46;
    return `
      <g class="spoke" style="--c:${dim.color};--d:${delay}ms">
        <line class="spoke-tick" x1="${tx0.toFixed(2)}" y1="${ty0.toFixed(2)}" x2="${tx1.toFixed(2)}" y2="${ty1.toFixed(2)}" />
        <line class="spoke-line" x1="${x0.toFixed(2)}" y1="${y0.toFixed(2)}" x2="${x1.toFixed(2)}" y2="${y1.toFixed(2)}" pathLength="1" />
        <circle class="spoke-dot" cx="${x1.toFixed(2)}" cy="${y1.toFixed(2)}" r="3.4" />
      </g>`;
  }).join('');

  const labels = DIMS.map((dim, index) => {
    const angle = (-90 + index * 30) * (Math.PI / 180);
    const [x, y] = polar(c, c, 158, angle);
    const cos = Math.cos(angle);
    const anchor = cos > 0.35 ? 'start' : cos < -0.35 ? 'end' : 'middle';
    return `<span class="bar-cell" style="--x:${((x / size) * 100).toFixed(2)}%;--y:${((y / size) * 100).toFixed(2)}%;--c:${dim.color};--anchor:${anchor}">${escapeHtml(dim.short)}</span>`;
  }).join('');

  return `
    <div class="compass">
      <svg class="compass-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="十二系形态示意：十二根长度不同的辐条围成一圈">
        ${rings}
        ${spokes}
        <circle cx="${c}" cy="${c}" r="${inner}" fill="none" stroke="var(--line-strong)" stroke-width="0.8" />
        <text class="compass-core" x="${c}" y="${c + 5}" text-anchor="middle">12</text>
      </svg>
      <div class="bars-grid" aria-hidden="true">${labels}</div>
    </div>`;
}

export function sigilOf(dim) {
  return dim.short.slice(0, 1);
}

/**
 * 十二维分布图：12 个点围成一圈，半径由得分决定；主维度加一圈光晕。
 * @param {Array<{code:string,score:number}>} ranked
 */
export function orbitSVG(ranked) {
  const size = 384;
  const center = size / 2;
  const base = 136;
  const minR = 30;
  const byCode = Object.fromEntries(ranked.map((item) => [item.code, item.score]));
  const primary = ranked[0]?.code;
  const primaryColor = DIMS.find((dim) => dim.code === primary)?.color ?? '#5a4a7a';
  const points = DIMS.map((dim, index) => {
    const angle = (-90 + index * 30) * (Math.PI / 180);
    const score = byCode[dim.code] ?? 0;
    const radius = minR + (score / 100) * (base - minR);
    return {
      dim,
      index,
      angle,
      score,
      radius,
      x: center + Math.cos(angle) * radius,
      y: center + Math.sin(angle) * radius,
    };
  });

  const path = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`)
    .join(' ');
  const rings = [0.33, 0.66, 1]
    .map(
      (ratio) =>
        `<circle cx="${center}" cy="${center}" r="${(base * ratio).toFixed(2)}" fill="none" stroke="var(--line)" stroke-width="0.8" stroke-dasharray="2 5" />`
    )
    .join('');

  const ticks = points
    .map((point) => {
      const [x2, y2] = polar(center, center, base, point.angle);
      return `<line x1="${center}" y1="${center}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="var(--line)" stroke-width="0.6" />`;
    })
    .join('');

  const dots = points
    .map((point) => {
      const isPrimary = point.dim.code === primary;
      return `
        <g class="orbit-dot" style="--c:${point.dim.color};--d:${point.index * 40}ms">
          <circle cx="${point.x.toFixed(2)}" cy="${point.y.toFixed(2)}" r="${isPrimary ? 13 : 8}" fill="${point.dim.color}" opacity="${isPrimary ? 0.16 : 0}" />
          <circle cx="${point.x.toFixed(2)}" cy="${point.y.toFixed(2)}" r="${isPrimary ? 5.2 : 3.6}" fill="${point.dim.color}" stroke="var(--paper-2)" stroke-width="${isPrimary ? 2 : 1.4}" />
          ${isPrimary ? `<circle cx="${point.x.toFixed(2)}" cy="${point.y.toFixed(2)}" r="18" fill="none" stroke="${point.dim.color}" stroke-width="0.8" stroke-dasharray="3 4" />` : ''}
        </g>`;
    })
    .join('');

  const labels = points
    .map((point) => {
      const [x, y] = polar(center, center, base + 17, point.angle);
      const isPrimary = point.dim.code === primary;
      const anchor = Math.abs(Math.cos(point.angle)) < 0.2 ? 'middle' : Math.cos(point.angle) > 0 ? 'start' : 'end';
      return `<text class="orbit-label${isPrimary ? ' is-primary' : ''}" x="${x.toFixed(2)}" y="${(y + 3.4).toFixed(2)}" text-anchor="${anchor}" style="--c:${point.dim.color}">${escapeHtml(point.dim.short)}</text>`;
    })
    .join('');

  return `
    <svg class="orbit-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="十二维情感投入分布，主维度是${escapeHtml(ranked[0]?.code ?? '')}">
      ${rings}
      ${ticks}
      <path class="orbit-shape" d="${path} Z" pathLength="1" fill="${primaryColor}" fill-opacity="0.1" stroke="var(--ink)" stroke-opacity="0.6" stroke-width="1.1" stroke-linejoin="round" />
      ${dots}
      ${labels}
      <circle cx="${center}" cy="${center}" r="2" fill="var(--ink)" />
    </svg>`;
}
