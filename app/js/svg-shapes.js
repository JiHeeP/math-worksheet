'use strict';

/**
 * SVG 도형 · 넓이 모델 생성 헬퍼
 *
 * 다각형 둘레/넓이, 단위 모눈, 분수 곱셈 넓이 모델, 두 자리×두 자리 곱셈 넓이 그림을 담당합니다.
 */

const SHAPE_VIEW_WIDTH = 160;
const SHAPE_BOTTOM_Y = 80;

function clampValue(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function safePositive(value, fallback = 1) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : fallback;
}

function svgNum(value) {
  return Number(Number(value).toFixed(1));
}

function fitProportionalBox(unitWidth, unitHeight, {
  maxWidth = 104,
  maxHeight = 58,
  minRatio = 0.45,
  maxRatio = 3.4,
} = {}) {
  const ratio = clampValue(safePositive(unitWidth) / safePositive(unitHeight), minRatio, maxRatio);
  let width = maxWidth;
  let height = width / ratio;

  if (height > maxHeight) {
    height = maxHeight;
    width = height * ratio;
  }

  return { width: svgNum(width), height: svgNum(height) };
}

function centeredX(width) {
  return svgNum((SHAPE_VIEW_WIDTH - width) / 2);
}

function svgText(x, y, content, attrs = '') {
  return `<text x="${svgNum(x)}" y="${svgNum(y)}"${attrs ? ` ${attrs}` : ''}>${content}</text>`;
}

export function svgShell(inner) {
  return `<svg class="shape-svg" viewBox="0 0 160 104" aria-hidden="true">${inner}</svg>`;
}

export function unitGridSvg(cols, rows) {
  const cell = 20;
  const width = cols * cell;
  const height = rows * cell;
  const startX = 18;
  const startY = 18;
  const rects = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      rects.push(`<rect class="grid-fill" x="${startX + (x * cell)}" y="${startY + (y * cell)}" width="${cell}" height="${cell}"></rect>`);
    }
  }

  for (let x = 0; x <= cols; x++) {
    rects.push(`<line class="grid-line" x1="${startX + (x * cell)}" y1="${startY}" x2="${startX + (x * cell)}" y2="${startY + height}"></line>`);
  }

  for (let y = 0; y <= rows; y++) {
    rects.push(`<line class="grid-line" x1="${startX}" y1="${startY + (y * cell)}" x2="${startX + width}" y2="${startY + (y * cell)}"></line>`);
  }

  rects.push(`<text x="${startX + width + 8}" y="${startY + 15}">한 칸 = 1㎠</text>`);
  return svgShell(rects.join(''));
}

/* ── 분수의 곱셈 넓이 모델 ── */

const AREA_MODEL_COLORS = {
  cols: '#cfe3f7',
  rows: '#fff1b8',
  overlap: '#a8d8a0',
  improper: '#dcdcf3',
};

function svgFracLabel(cx, cy, n, d) {
  return `<text class="frac-label" x="${svgNum(cx)}" y="${svgNum(cy - 1.5)}" text-anchor="middle">${n}</text>` +
    `<line class="frac-label-line" x1="${svgNum(cx - 6)}" y1="${svgNum(cy + 0.5)}" x2="${svgNum(cx + 6)}" y2="${svgNum(cy + 0.5)}"></line>` +
    `<text class="frac-label" x="${svgNum(cx)}" y="${svgNum(cy + 9.5)}" text-anchor="middle">${d}</text>`;
}

function svgBracketTop(x1, x2, y) {
  return `<path class="bracket" d="M ${svgNum(x1)} ${svgNum(y)} v -3 H ${svgNum(x2)} v 3"></path>`;
}

function svgBracketLeft(y1, y2, x) {
  return `<path class="bracket" d="M ${svgNum(x)} ${svgNum(y1)} h -3 V ${svgNum(y2)} h 3"></path>`;
}

export function fracAreaModelSvg(n1, d1, n2, d2) {
  const size = 70;
  const x0 = 46;
  const y0 = 28;
  const cw = size / d1;
  const rh = size / d2;
  const parts = [];
  const answer = (inner) => `<g class="area-answer">${inner}</g>`;

  parts.push(`<rect class="area-base" x="${x0}" y="${y0}" width="${size}" height="${size}"></rect>`);
  parts.push(`<rect x="${x0}" y="${y0}" width="${svgNum(cw * n1)}" height="${size}" fill="${AREA_MODEL_COLORS.cols}"></rect>`);
  parts.push(answer(
    `<rect x="${x0}" y="${y0}" width="${size}" height="${svgNum(rh * n2)}" fill="${AREA_MODEL_COLORS.rows}"></rect>` +
    `<rect x="${x0}" y="${y0}" width="${svgNum(cw * n1)}" height="${svgNum(rh * n2)}" fill="${AREA_MODEL_COLORS.overlap}"></rect>`
  ));

  for (let k = 1; k < d1; k++) {
    const x = svgNum(x0 + (k * cw));
    parts.push(`<line class="area-line" x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + size}"></line>`);
  }
  const rowLines = [];
  for (let k = 1; k < d2; k++) {
    const y = svgNum(y0 + (k * rh));
    rowLines.push(`<line class="area-line" x1="${x0}" y1="${y}" x2="${x0 + size}" y2="${y}"></line>`);
  }
  parts.push(answer(rowLines.join('')));
  parts.push(`<rect class="area-outline" x="${x0}" y="${y0}" width="${size}" height="${size}"></rect>`);

  parts.push(svgBracketTop(x0, x0 + (cw * n1), y0 - 3));
  parts.push(svgFracLabel(x0 + (cw * n1 / 2), y0 - 18, n1, d1));
  parts.push(answer(
    svgBracketLeft(y0, y0 + (rh * n2), x0 - 3) +
    svgFracLabel(x0 - 17, y0 + (rh * n2 / 2), n2, d2)
  ));

  return svgShell(parts.join(''));
}

export function mixedAreaModelSvg(w1, n1, d1, w2, n2, d2) {
  const cols = w1 + 1;
  const rows = w2 + 1;
  const left = 46;
  const right = 170;
  const yB = 94;
  const unit = Math.min(46, (right - left) / cols, (yB - 6) / rows);
  const x0 = left + (((right - left) - (cols * unit)) / 2);
  const gw = cols * unit;
  const gh = rows * unit;
  const yT = yB - gh;
  const sw = (w1 + (n1 / d1)) * unit;
  const sh = (w2 + (n2 / d2)) * unit;
  const parts = [];

  parts.push(`<rect class="area-base" x="${svgNum(x0)}" y="${svgNum(yT)}" width="${svgNum(gw)}" height="${svgNum(gh)}"></rect>`);
  parts.push(`<rect x="${svgNum(x0)}" y="${svgNum(yB - sh)}" width="${svgNum(sw)}" height="${svgNum(sh)}" fill="${AREA_MODEL_COLORS.improper}"></rect>`);

  for (let k = 1; k < cols * d1; k++) {
    const x = svgNum(x0 + (k * unit / d1));
    parts.push(`<line class="${k % d1 === 0 ? 'area-unit-line' : 'area-dash-line'}" x1="${x}" y1="${svgNum(yT)}" x2="${x}" y2="${svgNum(yB)}"></line>`);
  }
  for (let k = 1; k < rows * d2; k++) {
    const y = svgNum(yB - (k * unit / d2));
    parts.push(`<line class="${k % d2 === 0 ? 'area-unit-line' : 'area-dash-line'}" x1="${svgNum(x0)}" y1="${y}" x2="${svgNum(x0 + gw)}" y2="${y}"></line>`);
  }
  parts.push(`<rect class="area-outline" x="${svgNum(x0)}" y="${svgNum(yT)}" width="${svgNum(gw)}" height="${svgNum(gh)}"></rect>`);

  parts.push(svgText(x0 - 4, yB + 11, 0, 'text-anchor="end"'));
  for (let k = 1; k <= cols; k++) {
    parts.push(svgText(x0 + (k * unit), yB + 11, k, 'text-anchor="middle"'));
  }
  for (let k = 1; k <= rows; k++) {
    parts.push(svgText(x0 - 4, yB - (k * unit) + 4, k, 'text-anchor="end"'));
  }

  const gap = 13;
  const depth = 12;
  const by = yB + gap;
  const lx = x0 - gap;
  parts.push(`<path class="area-arc" d="M ${svgNum(x0)} ${svgNum(by)} Q ${svgNum(x0 + (sw / 2))} ${svgNum(by + (depth * 2))} ${svgNum(x0 + sw)} ${svgNum(by)}"></path>`);
  parts.push(svgFracLabel(x0 + (sw / 2), by + depth + 12, (w1 * d1) + n1, d1));
  parts.push(`<path class="area-arc" d="M ${svgNum(lx)} ${svgNum(yB)} Q ${svgNum(lx - (depth * 2))} ${svgNum(yB - (sh / 2))} ${svgNum(lx)} ${svgNum(yB - sh)}"></path>`);
  parts.push(svgFracLabel(lx - depth - 10, yB - (sh / 2), (w2 * d2) + n2, d2));

  return `<svg class="shape-svg area-model-svg" viewBox="0 0 176 144" aria-hidden="true">${parts.join('')}</svg>`;
}

/* ── 다각형 둘레/넓이 도형 ── */

export function rectangleSvg(w, h) {
  const size = fitProportionalBox(w, h, { maxWidth: 104, maxHeight: 58, minRatio: 0.4, maxRatio: 3.6 });
  const x = svgNum(Math.max(4, Math.min(centeredX(size.width), 126 - size.width)));
  const y = svgNum(SHAPE_BOTTOM_Y - size.height);
  const sideTextX = x + size.width + 8;
  const sideAnchor = sideTextX > 145 ? 'end' : 'start';

  return svgShell(`
    <rect class="outline" x="${x}" y="${y}" width="${size.width}" height="${size.height}"></rect>
    ${svgText(x + (size.width / 2), y - 6, `${w}cm`, 'text-anchor="middle"')}
    ${svgText(sideAnchor === 'end' ? 154 : sideTextX, y + (size.height / 2) + 4, `${h}cm`, `text-anchor="${sideAnchor}"`)}
  `);
}

export function perimeterParallelogramSvg(base, side) {
  return svgShell(`
    <polygon class="outline" points="36,78 122,78 102,28 16,28"></polygon>
    <text x="44" y="95">${base}cm</text>
    <text x="13" y="57">${side}cm</text>
  `);
}

const TRIANGLE_APEX_RATIOS = [0.5, 0.28, 0.72, 0.4, 0.6, 0.14, 0.86, 0.48];

function variantValue(values, variant = 0) {
  const safeIndex = Math.max(0, Number(variant) || 0);
  return values[safeIndex % values.length];
}

export function triangleSvg(base, height, variant = 0) {
  const size = fitProportionalBox(base, height, { maxWidth: 108, maxHeight: 58, minRatio: 0.55, maxRatio: 3.2 });
  const x = centeredX(size.width);
  const baseY = SHAPE_BOTTOM_Y;
  const topY = svgNum(baseY - size.height);
  const apexX = svgNum(x + (size.width * variantValue(TRIANGLE_APEX_RATIOS, variant)));
  const heightAnchor = apexX > 92 ? 'end' : 'start';
  const heightLabelX = heightAnchor === 'end' ? apexX - 8 : apexX + 8;

  return svgShell(`
    <polygon class="outline" points="${x},${baseY} ${svgNum(x + size.width)},${baseY} ${apexX},${topY}"></polygon>
    <line class="guide" x1="${apexX}" y1="${topY}" x2="${apexX}" y2="${baseY}"></line>
    ${svgText(heightLabelX, topY + (size.height / 2) + 4, `높이 ${height}cm`, `text-anchor="${heightAnchor}"`)}
    ${svgText(x + (size.width / 2), baseY + 16, `밑변 ${base}cm`, 'text-anchor="middle"')}
  `);
}

const PARALLELOGRAM_SLANTS = [18, -18, 10, -24, 26, -10, 22, -14];

function parallelogramGeometry(base, height, variant = 0) {
  const size = fitProportionalBox(base, height, { maxWidth: 94, maxHeight: 56, minRatio: 0.7, maxRatio: 3.1 });
  const maxSlant = Math.min(28, Math.max(10, size.width * 0.32));
  const slant = svgNum(clampValue(variantValue(PARALLELOGRAM_SLANTS, variant), -maxSlant, maxSlant));
  const totalWidth = size.width + Math.abs(slant);
  const x = svgNum(((SHAPE_VIEW_WIDTH - totalWidth) / 2) + Math.max(0, -slant));
  const bottomY = SHAPE_BOTTOM_Y;
  const topY = svgNum(bottomY - size.height);
  const guideX = svgNum(slant >= 0 ? x + slant : x + size.width + slant);

  return {
    x,
    bottomY,
    topY,
    width: size.width,
    height: size.height,
    slant,
    guideX,
    points: `${x},${bottomY} ${svgNum(x + size.width)},${bottomY} ${svgNum(x + size.width + slant)},${topY} ${svgNum(x + slant)},${topY}`,
  };
}

export function parallelogramSvg(base, height, variant = 0) {
  const shape = parallelogramGeometry(base, height, variant);
  const heightAnchor = shape.guideX > 84 ? 'end' : 'start';
  const heightLabelX = heightAnchor === 'end' ? shape.guideX - 8 : shape.guideX + 8;

  return svgShell(`
    <polygon class="outline" points="${shape.points}"></polygon>
    <line class="guide" x1="${shape.guideX}" y1="${shape.topY}" x2="${shape.guideX}" y2="${shape.bottomY}"></line>
    ${svgText(shape.x + (shape.width / 2), shape.bottomY + 16, `밑변 ${base}cm`, 'text-anchor="middle"')}
    ${svgText(heightLabelX, shape.topY + (shape.height / 2) + 4, `높이 ${height}cm`, `text-anchor="${heightAnchor}"`)}
  `);
}

const TRAPEZOID_TOP_POSITIONS = [0.5, 0.2, 0.8, 0.34, 0.66, 0.1, 0.9, 0.44];

export function trapezoidSvg(top, bottom, height, variant = 0) {
  const size = fitProportionalBox(bottom, height, { maxWidth: 108, maxHeight: 56, minRatio: 0.75, maxRatio: 3.4 });
  const bottomX = centeredX(size.width);
  const bottomY = SHAPE_BOTTOM_Y;
  const topY = svgNum(bottomY - size.height);
  const topWidth = svgNum(clampValue(size.width * (safePositive(top) / safePositive(bottom)), 28, size.width - 10));
  const topRange = Math.max(0, size.width - topWidth);
  const topX = svgNum(bottomX + (topRange * variantValue(TRAPEZOID_TOP_POSITIONS, variant)));
  const guideX = svgNum(topX + topWidth);
  const heightAnchor = guideX > 88 ? 'end' : 'start';
  const heightLabelX = heightAnchor === 'end' ? guideX - 8 : guideX + 8;

  return svgShell(`
    <polygon class="outline" points="${bottomX},${bottomY} ${svgNum(bottomX + size.width)},${bottomY} ${svgNum(topX + topWidth)},${topY} ${topX},${topY}"></polygon>
    <line class="guide" x1="${guideX}" y1="${topY}" x2="${guideX}" y2="${bottomY}"></line>
    ${svgText(topX + (topWidth / 2), topY - 7, `윗변 ${top}cm`, 'text-anchor="middle"')}
    ${svgText(bottomX + (size.width / 2), bottomY + 16, `아랫변 ${bottom}cm`, 'text-anchor="middle"')}
    ${svgText(heightLabelX, topY + (size.height / 2) + 4, `높이 ${height}cm`, `text-anchor="${heightAnchor}"`)}
  `);
}

export function rhombusSvg(d1, d2) {
  const size = fitProportionalBox(d1, d2, { maxWidth: 104, maxHeight: 66, minRatio: 0.55, maxRatio: 3 });
  const cx = SHAPE_VIEW_WIDTH / 2;
  const cy = 52;
  const leftX = svgNum(cx - (size.width / 2));
  const rightX = svgNum(cx + (size.width / 2));
  const topY = svgNum(cy - (size.height / 2));
  const bottomY = svgNum(cy + (size.height / 2));

  return svgShell(`
    <polygon class="outline" points="${cx},${topY} ${rightX},${cy} ${cx},${bottomY} ${leftX},${cy}"></polygon>
    <line class="guide" x1="${leftX}" y1="${cy}" x2="${rightX}" y2="${cy}"></line>
    <line class="guide" x1="${cx}" y1="${topY}" x2="${cx}" y2="${bottomY}"></line>
    ${svgText(cx, topY - 7, `대각선 ${d1}cm`, 'text-anchor="middle"')}
    ${svgText(cx, bottomY + 12, `대각선 ${d2}cm`, 'text-anchor="middle"')}
  `);
}

export function perimeterRhombusSvg(side) {
  return svgShell(`
    <polygon class="outline" points="78,18 122,52 78,86 34,52"></polygon>
    <text x="98" y="41">${side}cm</text>
  `);
}

export function perimeterTriangleSvg(a, b, c) {
  return svgShell(`
    <polygon class="outline" points="24,78 124,78 70,18"></polygon>
    <text x="54" y="94">${a}cm</text>
    <text x="30" y="49">${b}cm</text>
    <text x="97" y="48">${c}cm</text>
  `);
}

/** (두 자리 수) × (두 자리 수) 넓이 그림 — 곱하는 수 b 를 몇십과 몇으로 가른 직사각형 */
export function mulSplitAreaSvg(a, tens, ones) {
  const x0 = 26;
  const y0 = 18;
  const totalW = 150;
  const h = 70;
  const b = (tens * 10) + ones;
  let onesW = Math.max(26, totalW * ones / b);
  const tensW = totalW - onesW;
  onesW = totalW - tensW;
  const xMid = x0 + tensW;
  const yB = y0 + h;
  const parts = [];

  parts.push(`<rect x="${x0}" y="${y0}" width="${svgNum(tensW)}" height="${h}" fill="${AREA_MODEL_COLORS.cols}"></rect>`);
  parts.push(`<rect x="${svgNum(xMid)}" y="${y0}" width="${svgNum(onesW)}" height="${h}" fill="${AREA_MODEL_COLORS.rows}"></rect>`);
  parts.push(`<line class="area-unit-line" x1="${svgNum(xMid)}" y1="${y0}" x2="${svgNum(xMid)}" y2="${yB}"></line>`);
  parts.push(`<rect class="area-outline" x="${x0}" y="${y0}" width="${totalW}" height="${h}"></rect>`);

  parts.push(svgText(x0 + (tensW / 2), y0 + (h / 2) + 6, '㉮', 'text-anchor="middle" class="mul-area-part"'));
  parts.push(svgText(xMid + (onesW / 2), y0 + (h / 2) + 6, '㉯', 'text-anchor="middle" class="mul-area-part"'));

  parts.push(svgText(x0 - 5, y0 + (h / 2) + 4, a, 'text-anchor="end" class="mul-area-len"'));
  parts.push(svgText(x0 + (totalW / 2), y0 - 6, b, 'text-anchor="middle" class="mul-area-len"'));
  parts.push(svgText(x0 + (tensW / 2), yB + 14, tens * 10, 'text-anchor="middle" class="mul-area-len"'));
  parts.push(svgText(xMid + (onesW / 2), yB + 14, ones, 'text-anchor="middle" class="mul-area-len"'));

  return `<svg class="shape-svg mul-area-svg" viewBox="0 0 186 108" aria-hidden="true">${parts.join('')}</svg>`;
}
