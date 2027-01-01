'use strict';

/**
 * 분수 · 빈칸 · 수모형 · 가르기 · 테이블 HTML 조각 헬퍼
 *
 * SVG 도형 함수들은 `./svg-shapes.js` 로 분리되었으며, 기존 import 호환을 위해 여기서도 re-export 합니다.
 */

import { escapeAttr, simplify } from './utils.js';

export {
  svgShell, unitGridSvg, fracAreaModelSvg, mixedAreaModelSvg,
  rectangleSvg, perimeterParallelogramSvg, triangleSvg, parallelogramSvg,
  trapezoidSvg, rhombusSvg, perimeterRhombusSvg, perimeterTriangleSvg,
  mulSplitAreaSvg,
} from './svg-shapes.js';

/* ── 분수/빈칸 HTML 헬퍼 ── */

export function fracD(n, d) {
  return `<span class="frac-d"><span class="ft">${n}</span><span class="fb">${d}</span></span>`;
}

export function mixedD(w, n, d) {
  return `<span class="mixed-d"><span class="whole">${w}</span>${fracD(n, d)}</span>`;
}

export function numBlank(value, unit = '') {
  return `<span class="num-blank" data-ans="${escapeAttr(value)}">${value}</span>${unit ? `<span class="unit-tail">${unit}</span>` : ''}`;
}

export function textBlank(value, minWidth = 72) {
  return `<span class="text-blank" style="min-width:${minWidth}px" data-ans="${escapeAttr(value)}">${value}</span>`;
}

export function symBlank(value) {
  return `<span class="sym-blank" data-ans="${escapeAttr(value)}">${value}</span>`;
}

export function multiBlank(values) {
  return values.map((v) => numBlank(v)).join(' ');
}

/* ── 수모형 (천·백·십·낱개) ── */

function repeatedHtml(count, render) {
  return Array.from({ length: count }, (_, index) => render(index)).join('');
}

function thousandBlockHtml(index) {
  return `<svg class="base-ten-thousand" viewBox="0 0 36 34" role="img" aria-label="천 모형 ${index + 1}">
    <polygon class="base-ten-thousand-top" points="9,2 27,2 34,9 16,9"></polygon>
    <polygon class="base-ten-thousand-side" points="27,2 34,9 34,27 27,20"></polygon>
    <rect class="base-ten-thousand-front" x="2" y="9" width="25" height="25"></rect>
    <line class="base-ten-thousand-edge" x1="2" y1="9" x2="9" y2="2"></line>
    <line class="base-ten-thousand-edge" x1="27" y1="9" x2="34" y2="9"></line>
    <line class="base-ten-thousand-edge" x1="27" y1="34" x2="34" y2="27"></line>
    <line class="base-ten-thousand-grid" x1="10.3" y1="9" x2="10.3" y2="34"></line>
    <line class="base-ten-thousand-grid" x1="18.6" y1="9" x2="18.6" y2="34"></line>
    <line class="base-ten-thousand-grid" x1="2" y1="17.3" x2="27" y2="17.3"></line>
    <line class="base-ten-thousand-grid" x1="2" y1="25.6" x2="27" y2="25.6"></line>
  </svg>`;
}

export function placeValueModelHtml({ thousands = 0, hundreds = 0, tens = 0, ones = 0 }) {
  const thousandBlocks = repeatedHtml(thousands, thousandBlockHtml);
  const hundredBlocks = repeatedHtml(hundreds, (index) => (
    `<span class="base-ten-hundred" aria-label="백 모형 ${index + 1}"></span>`
  ));
  const rods = repeatedHtml(tens, (rodIndex) => {
    const cells = repeatedHtml(10, (cellIndex) => (
      `<span class="base-ten-rod-cell" aria-hidden="true" data-cell="${cellIndex + 1}"></span>`
    ));
    return `<span class="base-ten-rod" aria-label="십 모형 ${rodIndex + 1}">${cells}</span>`;
  });
  const cubes = repeatedHtml(ones, (cubeIndex) => (
    `<span class="base-ten-one" aria-label="낱개 ${cubeIndex + 1}"></span>`
  ));

  const largeGroups = [
    thousandBlocks ? `<span class="base-ten-group base-ten-thousands" data-count="${thousands}">${thousandBlocks}</span>` : '',
    hundredBlocks ? `<span class="base-ten-group base-ten-hundreds" data-count="${hundreds}">${hundredBlocks}</span>` : '',
  ].join('');

  const smallGroups = [
    rods ? `<span class="base-ten-group base-ten-rods" data-count="${tens}">${rods}</span>` : '',
    cubes ? `<span class="base-ten-group base-ten-ones" data-count="${ones}">${cubes}</span>` : '',
  ].join('');

  const rows = [
    largeGroups ? `<span class="base-ten-row base-ten-large-row">${largeGroups}</span>` : '',
    smallGroups ? `<span class="base-ten-row base-ten-small-row">${smallGroups}</span>` : '',
  ].join('');

  const labelParts = [
    thousands ? `천 모형 ${thousands}개` : '',
    hundreds ? `백 모형 ${hundreds}개` : '',
    tens ? `십 모형 ${tens}개` : '',
    ones ? `낱개 ${ones}개` : '',
  ].filter(Boolean).join(', ');

  return `<span class="base-ten-model place-value-model" aria-label="${escapeAttr(labelParts)}">${rows}</span>`;
}

export function baseTenModelHtml(tens, ones) {
  return placeValueModelHtml({ tens, ones });
}

export function fracBlank(n, d) {
  return `<span class="frac-blank">
    <span class="fb-top" data-ans="${escapeAttr(n)}">${n}</span>
    <span class="fb-line"></span>
    <span class="fb-bot" data-ans="${escapeAttr(d)}">${d}</span>
  </span>`;
}

export function mixedBlank(w, n, d) {
  return `<span class="mixed-d"><span class="num-blank" data-ans="${escapeAttr(w)}">${w}</span>${fracBlank(n, d)}</span>`;
}

/** 가르기 다이어그램 (1·2학년 받아올림/내림 가르기 풀이용) */
export function splitDiagramHtml(num, part1, part2) {
  return `<span class="split-container">
    <span class="split-target-num">${num}</span>
    <svg class="split-line-svg" viewBox="0 0 60 16" xmlns="http://www.w3.org/2000/svg">
      <line x1="30" y1="0" x2="12" y2="16" stroke="#333" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="30" y1="0" x2="48" y2="16" stroke="#333" stroke-width="1.5" stroke-linecap="round"/>
    </svg>
    <span class="bottom-boxes">
      <span class="small-box" data-ans="${escapeAttr(part1)}"><span class="small-box-answer">${part1}</span></span>
      <span class="small-box" data-ans="${escapeAttr(part2)}"><span class="small-box-answer">${part2}</span></span>
    </span>
  </span>`;
}

export function formulaResultHtml(num, den) {
  const [sn, sd] = simplify(num, den);
  if (sd === 1) return numBlank(sn);
  if (sn > sd) {
    const whole = Math.floor(sn / sd);
    const remain = sn % sd;
    if (remain === 0) return numBlank(whole);
    return mixedBlank(whole, remain, sd);
  }
  return fracBlank(sn, sd);
}

/** 분모 같은 분수 계산의 답 (4학년용): 약분하지 않는다. */
export function sameDenResultHtml(num, d) {
  const whole = Math.floor(num / d);
  const remain = num % d;
  if (remain === 0) return numBlank(whole);
  if (whole === 0) return fracBlank(remain, d);
  return mixedBlank(whole, remain, d);
}

/* ── 테이블 헬퍼 ── */

export function relationTableHtml(xLabel, yLabel, xs, ys) {
  const headCells = xs.map((value) => `<td>${value}</td>`).join('');
  const bodyCells = ys.map((value) => `<td>${value}</td>`).join('');
  return `<table class="relation-table">
    <tbody>
      <tr><th>${xLabel}</th>${headCells}</tr>
      <tr><th>${yLabel}</th>${bodyCells}</tr>
    </tbody>
  </table>`;
}
