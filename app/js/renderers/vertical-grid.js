'use strict';

/**
 * 세로셈 격자 렌더러 (자연수 PDF 격자 + 소수 곱셈/나눗셈 격자)
 */

import { escapeAttr } from '../utils.js';

/* ── 소수 세로셈 · 나눗셈 격자 ── */

function decimalParts(value) {
  const text = String(value);
  const pointIndex = text.indexOf('.');
  const digits = text.replace('.', '').split('');
  return {
    digits,
    decimalAfter: pointIndex === -1 ? null : text.slice(0, pointIndex).length,
  };
}

function decimalStartCol(parts, cols) {
  return cols - parts.digits.length + 1;
}

function decimalDigitNode(digit, col, row, isAnswer = false, colOffset = 1) {
  const safeDigit = escapeAttr(digit);
  const answerAttr = isAnswer ? ` data-ans="${safeDigit}"` : '';
  const answerClass = isAnswer ? ' decimal-answer-digit' : '';
  return `<span class="decimal-grid-digit${answerClass}" style="--grid-col:${col + colOffset};--row:${row};"${answerAttr}>${safeDigit}</span>`;
}

function decimalDigitNodes(parts, startCol, row, isAnswer = false, colOffset = 1) {
  return parts.digits
    .map((digit, i) => decimalDigitNode(digit, startCol + i, row, isAnswer, colOffset))
    .join('');
}

function decimalPointNode(parts, startCol, row, isAnswer = false, lineOffset = 2) {
  if (parts.decimalAfter === null) return '';
  const line = (startCol - 1) + parts.decimalAfter;
  const answerClass = isAnswer ? ' decimal-answer-point' : '';
  return `<span class="decimal-point-on-line${answerClass}" style="--grid-line:${line + lineOffset};--row:${row};"></span>`;
}

/** 소수 곱셈 세로셈 격자 (문제 영역 | 구분선 | 계산 영역) */
function decimalVerticalGridHtml(problem) {
  const num1 = decimalParts(problem.num1);
  const num2 = decimalParts(problem.num2);
  const ans = decimalParts(problem.workAns ?? problem.ans);
  const workRows = problem.workRows ?? 2;
  const cols = Math.max(num1.digits.length, num2.digits.length, ans.digits.length, 4);
  const rows = workRows + 3;
  const topStart = decimalStartCol(num1, cols);
  const bottomStart = decimalStartCol(num2, cols);
  const answerStart = decimalStartCol(ans, cols);

  const body = [
    '<div class="decimal-grid-surface"></div>',
    '<span class="decimal-vertical-sep-line"></span>',
    `<span class="decimal-grid-op" style="--row:2;">${problem.op}</span>`,
    decimalDigitNodes(num1, topStart, 1),
    decimalPointNode(num1, topStart, 1),
    decimalDigitNodes(num2, bottomStart, 2),
    decimalPointNode(num2, bottomStart, 2),
    workRows > 0 ? `<span class="decimal-vertical-sum-line" style="--sum-row:${rows};"></span>` : '',
    decimalDigitNodes(ans, answerStart, rows, true),
    decimalPointNode(ans, answerStart, rows, true),
  ].join('');

  return `<div class="decimal-vertical-grid" style="--cols:${cols};--rows:${rows};">${body}</div>`;
}

export function renderDecimalVertical(problem, idx) {
  return `<div class="problem-item decimal-grid-item"><div class="problem-num">${idx}</div>${decimalVerticalGridHtml(problem)}</div>`;
}

/** 자연수 세로셈 → (1/□ 배) → 소수 세로셈 */
export function renderDecimalNaturalStep(problem, idx) {
  return `<div class="problem-item decimal-grid-item decimal-natural-item"><div class="problem-num">${idx}</div>
    <div class="decimal-natural-step">
      ${decimalVerticalGridHtml(problem.natural)}
      <div class="decimal-natural-relation">
        <div class="decimal-natural-ratio">${problem.relationHtml}</div>
        <div class="decimal-natural-arrow">\u2192</div>
      </div>
      ${decimalVerticalGridHtml(problem.decimal)}
    </div>
  </div>`;
}

export function renderDecimalLongDiv(problem, idx) {
  const dvsr = problem.workDvsr ?? problem.dvsr;
  const dvnd = problem.workDvnd ?? problem.dvnd;
  const quot = problem.quot ?? problem.ans;
  const divisor = decimalParts(dvsr);
  const dividend = decimalParts(dvnd);
  const quotient = decimalParts(quot);
  const divisorCols = Math.max(divisor.digits.length, 1);
  const workCols = Math.max(dividend.digits.length, quotient.digits.length, 4);
  const workRows = problem.workRows ?? 5;
  const rows = workRows + 2;
  const divisorStart = decimalStartCol(divisor, divisorCols);
  const dividendStart = divisorCols + 1;
  const quotientStart = divisorCols + 1;
  const totalCols = divisorCols + workCols;

  const html = [
    '<div class="decimal-longdiv-surface"></div>',
    `<span class="decimal-longdiv-top-line" style="--start-line:${divisorCols + 1};"></span>`,
    `<span class="decimal-longdiv-side-line" style="--side-line:${divisorCols + 1};"></span>`,
    decimalDigitNodes(quotient, quotientStart, 1, true, 0),
    decimalPointNode(quotient, quotientStart, 1, true, 1),
    decimalDigitNodes(divisor, divisorStart, 2, false, 0),
    decimalPointNode(divisor, divisorStart, 2, false, 1),
    decimalDigitNodes(dividend, dividendStart, 2, false, 0),
    decimalPointNode(dividend, dividendStart, 2, false, 1),
  ].join('');

  return `<div class="problem-item decimal-grid-item"><div class="problem-num">${idx}</div><div class="decimal-longdiv-grid" style="--divisor-cols:${divisorCols};--work-cols:${workCols};--start-line:${divisorCols + 1};--cols:${totalCols};--rows:${rows};">${html}</div></div>`;
}

/* ── 자연수 PDF 격자 세로셈 · 나눗셈 ── */

function pdfDigits(num, cols) {
  const digits = String(Math.abs(num)).split('').map(Number);
  while (digits.length < cols) digits.unshift(null);
  return digits;
}

function pdfCell(digit) {
  return digit !== null ? digit : '';
}

export function renderPdfAddSub(problem, idx) {
  const cols = Math.max(
    String(problem.num1).length,
    String(problem.num2).length,
    String(Math.abs(problem.ans)).length,
  );
  const d1 = pdfDigits(problem.num1, cols);
  const d2 = pdfDigits(problem.num2, cols);
  const da = pdfDigits(problem.ans, cols);

  let rows = '';
  rows += '<tr>' + '<td></td>' + d1.map((d) => `<td>${pdfCell(d)}</td>`).join('') + '</tr>';
  rows += '<tr>' + `<td class="pdf-op-cell pdf-sep-bottom">${problem.op}</td>` + d2.map((d) => `<td class="pdf-sep-bottom">${pdfCell(d)}</td>`).join('') + '</tr>';
  rows += '<tr>' + '<td></td>' + da.map((d) => `<td class="ans-digit">${pdfCell(d)}</td>`).join('') + '</tr>';

  return `<div class="problem-item"><div class="problem-num">${idx}</div><table class="pdf-grid-table">${rows}</table></div>`;
}

export function renderPdfMulShort(problem, idx) {
  const cols = Math.max(String(problem.num1).length, String(problem.num2).length, String(problem.ans).length);
  const d1 = pdfDigits(problem.num1, cols);
  const d2 = pdfDigits(problem.num2, cols);
  const da = pdfDigits(problem.ans, cols);

  let rows = '';
  rows += '<tr>' + '<td></td>' + d1.map((d) => `<td>${pdfCell(d)}</td>`).join('') + '</tr>';
  rows += '<tr>' + '<td class="pdf-op-cell pdf-sep-bottom">\u00d7</td>' + d2.map((d) => `<td class="pdf-sep-bottom">${pdfCell(d)}</td>`).join('') + '</tr>';
  rows += '<tr>' + '<td></td>' + da.map((d) => `<td class="ans-digit">${pdfCell(d)}</td>`).join('') + '</tr>';

  return `<div class="problem-item"><div class="problem-num">${idx}</div><table class="pdf-grid-table">${rows}</table></div>`;
}

export function renderPdfMulLong(problem, idx) {
  const ones = problem.num2 % 10;
  const tens = Math.floor(problem.num2 / 10);
  const partial1 = problem.num1 * ones;
  const partial2 = problem.num1 * tens;
  const cols = Math.max(
    String(problem.num1).length, String(problem.num2).length,
    String(partial1).length, String(partial2).length + 1, String(problem.ans).length,
  );

  const d1 = pdfDigits(problem.num1, cols);
  const d2 = pdfDigits(problem.num2, cols);
  const dp1 = pdfDigits(partial1, cols);
  const dp2 = [];
  const p2Digits = String(partial2).split('').map(Number);
  while (dp2.length + p2Digits.length + 1 < cols) dp2.push(null);
  dp2.push(...p2Digits);
  dp2.push(null);
  const da = pdfDigits(problem.ans, cols);

  let rows = '';
  rows += '<tr>' + '<td></td>' + d1.map((d) => `<td>${pdfCell(d)}</td>`).join('') + '</tr>';
  rows += '<tr>' + '<td class="pdf-op-cell pdf-sep-bottom">\u00d7</td>' + d2.map((d) => `<td class="pdf-sep-bottom">${pdfCell(d)}</td>`).join('') + '</tr>';
  rows += '<tr>' + '<td></td>' + dp1.map((d) => `<td class="ans-digit">${pdfCell(d)}</td>`).join('') + '</tr>';
  rows += '<tr>' + '<td class="pdf-sep-bottom"></td>' + dp2.map((d) => `<td class="ans-digit pdf-sep-bottom">${pdfCell(d)}</td>`).join('') + '</tr>';
  rows += '<tr>' + '<td></td>' + da.map((d) => `<td class="ans-digit">${pdfCell(d)}</td>`).join('') + '</tr>';

  return `<div class="problem-item"><div class="problem-num">${idx}</div><table class="pdf-grid-table">${rows}</table></div>`;
}

function simulatePdfDivision(dvsr, dvnd) {
  const digits = String(dvnd);
  const steps = [];
  let current = 0;
  let started = false;

  for (let i = 0; i < digits.length; i++) {
    current = (current * 10) + parseInt(digits[i], 10);
    const quotientDigit = Math.floor(current / dvsr);
    if (quotientDigit > 0 || started) {
      started = true;
      const sub = quotientDigit * dvsr;
      steps.push({ sub, rem: current - sub });
      current -= sub;
    }
  }
  return steps;
}

export function renderPdfDiv(problem, idx) {
  const divisorCols = String(problem.dvsr).length;
  const workCols = String(problem.dvnd).length;
  const quotientDigits = pdfDigits(problem.quot, workCols);
  const divisorDigits = pdfDigits(problem.dvsr, divisorCols);
  const dividendDigits = pdfDigits(problem.dvnd, workCols);
  const steps = simulatePdfDivision(problem.dvsr, problem.dvnd);
  const workRowCount = Math.max(steps.length, 1);

  let html = '<tr>';
  for (let c = 0; c < divisorCols; c++) html += '<td></td>';
  for (let c = 0; c < workCols; c++) html += `<td class="pdf-b pdf-quot-border ans-digit">${pdfCell(quotientDigits[c])}</td>`;
  html += '</tr>';

  html += '<tr>';
  for (let c = 0; c < divisorCols; c++) {
    const cls = c === divisorCols - 1 ? 'pdf-dvsr-border' : '';
    html += `<td class="${cls}">${pdfCell(divisorDigits[c])}</td>`;
  }
  for (let c = 0; c < workCols; c++) html += `<td class="pdf-b">${pdfCell(dividendDigits[c])}</td>`;
  html += '</tr>';

  for (let row = 0; row < workRowCount; row++) {
    html += '<tr>';
    for (let c = 0; c < divisorCols; c++) html += '<td></td>';
    for (let c = 0; c < workCols; c++) html += '<td class="pdf-b"></td>';
    html += '</tr>';
    html += '<tr>';
    for (let c = 0; c < divisorCols; c++) html += '<td></td>';
    for (let c = 0; c < workCols; c++) html += '<td class="pdf-b" style="border-top:2.5px solid #2f3640;"></td>';
    html += '</tr>';
  }

  const remDigits = problem.showRem ? pdfDigits(problem.rem, workCols) : [];
  html += '<tr>';
  for (let c = 0; c < divisorCols; c++) html += '<td></td>';
  for (let c = 0; c < workCols; c++) {
    html += problem.showRem
      ? `<td class="pdf-b ans-digit">${pdfCell(remDigits[c])}</td>`
      : '<td class="pdf-b"></td>';
  }
  html += '</tr>';

  return `<div class="problem-item"><div class="problem-num">${idx}</div><table class="pdf-div-table">${html}</table></div>`;
}

export function renderPdfProblemByType(type, problem, idx) {
  if (type === 'addsub') return renderPdfAddSub(problem, idx);
  if (type === 'mul_s') return renderPdfMulShort(problem, idx);
  if (type === 'mul_l') return renderPdfMulLong(problem, idx);
  return renderPdfDiv(problem, idx);
}
