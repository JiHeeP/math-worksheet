'use strict';

/**
 * (두 자리 수) × (두 자리 수) 곱셈의 원리 6종 템플릿
 * (3-2 1단원, 5-2 곱셈과 나눗셈 총연습)
 */

import { josa } from '../utils.js';
import { numBlank } from '../helpers.js';
import { mulSplitAreaSvg } from '../svg-shapes.js';
import { htmlProblem } from './primitives.js';

const MUL = '<span class="op-txt">×</span>';
const EQ = '<span class="eq-txt">=</span>';
const PLUS = '<span class="op-txt">+</span>';

function mulParts({ a, tens, ones }) {
  const tensValue = tens * 10;
  const onesProduct = a * ones;
  const tensDigitProduct = a * tens;
  const tensProduct = tensDigitProduct * 10;
  return { tensValue, onesProduct, tensDigitProduct, tensProduct, total: onesProduct + tensProduct };
}

function mulPrincipleProblem(data, layout, html, itemClass) {
  return { ...htmlProblem(layout, html, itemClass), uniqueKeys: [`mul2d2d:${data.a}x${data.b}`] };
}

function mulPrincipleRows(lines, extraClass = '') {
  const rowsHtml = lines
    .filter(Boolean)
    .map((line) => `<div class="mul-principle-row">${line}</div>`)
    .join('');
  return `<div class="mul-principle-rows${extraClass ? ` ${extraClass}` : ''}">${rowsHtml}</div>`;
}

function mulColumnTable(a, b, rows, total) {
  const cols = Math.max(
    String(a).length, String(b).length,
    ...rows.map((r) => String(r.value).length),
    String(total.value).length,
  );
  const digitCells = (value, cls = '') => {
    const digits = String(value).split('');
    while (digits.length < cols) digits.unshift('');
    return digits.map((d) => `<td class="${cls}">${d}</td>`).join('');
  };
  const ansClass = (isAnswer) => (isAnswer ? 'mul-col-ans' : '');
  const labelCell = (label) => `<td class="mul-col-label">${label || ''}</td>`;

  let html = '';
  html += `<tr><td class="mul-col-op"></td>${digitCells(a)}${labelCell('')}</tr>`;
  html += `<tr class="mul-col-sep"><td class="mul-col-op">×</td>${digitCells(b)}${labelCell('')}</tr>`;
  rows.forEach((row, i) => {
    const sep = i === rows.length - 1 ? ' class="mul-col-sep"' : '';
    html += `<tr${sep}><td class="mul-col-op">${i === rows.length - 1 ? '+' : ''}</td>${digitCells(row.value, ansClass(row.answer))}${labelCell(row.label)}</tr>`;
  });
  html += `<tr><td class="mul-col-op"></td>${digitCells(total.value, ansClass(total.answer))}${labelCell('')}</tr>`;
  return `<table class="mul-col-table">${html}</table>`;
}

function inlineMulTens(data) {
  const { a, tens } = data;
  const { tensValue, tensDigitProduct, tensProduct } = mulParts(data);
  return [
    `${a} ${MUL} ${tens} ${EQ} ${numBlank(tensDigitProduct)}`,
    `${a} ${MUL} ${tensValue} ${EQ} ${numBlank(tensDigitProduct)} ${MUL} ${numBlank(10)} ${EQ} ${numBlank(tensProduct)}`,
  ];
}

function inlineMulArea(data) {
  const { a, b, tens, ones } = data;
  const { tensValue, onesProduct, tensProduct, total } = mulParts(data);
  return {
    svg: mulSplitAreaSvg(a, tens, ones),
    lines: [
      `㉮ ${a} ${MUL} ${numBlank(tensValue)} ${EQ} ${numBlank(tensProduct)}`,
      `㉯ ${a} ${MUL} ${numBlank(ones)} ${EQ} ${numBlank(onesProduct)}`,
      `${a} ${MUL} ${b} ${EQ} ${numBlank(tensProduct)} ${PLUS} ${numBlank(onesProduct)} ${EQ} ${numBlank(total)}`,
    ],
  };
}

function inlineMulSplit(data) {
  const { a, b, tens, ones } = data;
  const { tensValue, onesProduct, tensDigitProduct, tensProduct, total } = mulParts(data);
  return [
    `${a} ${MUL} ${b} ${EQ} ${a} ${MUL} ${numBlank(ones)} ${PLUS} ${a} ${MUL} ${numBlank(tensValue)}`,
    `${a} ${MUL} ${ones} ${EQ} ${numBlank(onesProduct)}`,
    `${a} ${MUL} ${tensValue} ${EQ} ${a} ${MUL} ${tens} ${MUL} 10`,
    `<span class="mul-indent"></span>${EQ} ${numBlank(tensDigitProduct)} ${MUL} 10 ${EQ} ${numBlank(tensProduct)}`,
    `${a} ${MUL} ${b} ${EQ} ${numBlank(onesProduct)} ${PLUS} ${numBlank(tensProduct)} ${EQ} ${numBlank(total)}`,
  ];
}

function mulVerticalPartialHtml(data) {
  const { a, b, ones } = data;
  const { tensValue, onesProduct, tensProduct, total } = mulParts(data);
  return mulColumnTable(a, b, [
    { value: onesProduct, answer: true, label: `← ${a} × ${numBlank(ones)}` },
    { value: tensProduct, answer: true, label: `← ${a} × ${numBlank(tensValue)}` },
  ], { value: total, answer: true });
}

function mulErrorFixHtml(data) {
  const { a, b, errorType } = data;
  const { tensValue, onesProduct, tensDigitProduct, tensProduct, total } = mulParts(data);
  const wrongRow = errorType === 'extraZero' ? tensProduct * 10 : tensDigitProduct;
  const wrongTotal = onesProduct + wrongRow;
  const table = mulColumnTable(a, b, [
    { value: onesProduct, answer: false },
    { value: wrongRow, answer: false },
  ], { value: wrongTotal, answer: false });
  const rows = mulPrincipleRows([
    `틀린 수 ${numBlank(wrongRow)}`,
    `${a} ${MUL} ${tensValue} ${EQ} ${numBlank(tensProduct)}`,
    `${a} ${MUL} ${b} ${EQ} ${numBlank(total)}`,
  ]);
  return `<div class="mul-error-fix">
    <div class="mul-error-work"><span class="mul-error-mark">✗</span>${table}</div>
    <div class="mul-error-arrow">→</div>
    ${rows}
  </div>`;
}

function inlineMulSentence(data) {
  const { a, b, tens, ones } = data;
  const { tensValue, onesProduct, tensDigitProduct, tensProduct, total } = mulParts(data);
  return [
    `${b}${josa.eunNeun(b)} ${numBlank(tensValue)}${josa.gwaWa(tensValue)} ${numBlank(ones)}${josa.eulReul(ones)} 더한 수예요.`,
    `그래서 ${a} × ${b}${josa.eunNeun(b)} ${a} × ${numBlank(ones)}${josa.gwaWa(ones)} ${a} × ${numBlank(tensValue)}${josa.eulReul(tensValue)} 더한 것과 같아요.`,
    `먼저 ${a} × ${ones} = ${numBlank(onesProduct)}`,
    `다음으로 ${tensValue}${josa.eunNeun(tensValue)} ${tens}의 ${numBlank(10)}배예요. 그래서 ${a} × ${tensValue}${josa.eunNeun(tensValue)} ${a} × ${tens}의 값 뒤에 0을 ${numBlank(1)}개 붙여요.`,
    `${a} × ${tens} = ${numBlank(tensDigitProduct)} 이므로 ${a} × ${tensValue} = ${numBlank(tensProduct)}`,
    `따라서 ${a} × ${b} = ${numBlank(onesProduct)} + ${numBlank(tensProduct)} = ${numBlank(total)}${josa.ieyo(total)}.`,
  ];
}

export const mulPrincipleTemplates = {
  mul2d2dTens: {
    grid: 'concept', count: 10,
    render: (data) => mulPrincipleProblem(data, 'concept-layout', mulPrincipleRows(inlineMulTens(data)), 'mul-principle'),
  },
  mul2d2dArea: {
    grid: 'wide', count: 6,
    render: (data) => {
      const { svg, lines } = inlineMulArea(data);
      return mulPrincipleProblem(data, 'shape-layout', `<div class="shape-card">${svg}${mulPrincipleRows(lines)}</div>`, 'mul-principle mul-principle-area');
    },
  },
  mul2d2dSplit: {
    grid: 'wide', count: 6,
    render: (data) => mulPrincipleProblem(data, 'concept-layout', mulPrincipleRows(inlineMulSplit(data)), 'mul-principle'),
  },
  mul2d2dVertical: {
    grid: 'wide', count: 6,
    render: (data) => mulPrincipleProblem(data, 'concept-layout', mulVerticalPartialHtml(data), 'mul-principle mul-principle-vertical'),
  },
  mul2d2dErrorFix: {
    grid: 'single', count: 4,
    render: (data) => mulPrincipleProblem(data, 'concept-layout', mulErrorFixHtml(data), 'mul-principle mul-principle-error'),
  },
  mul2d2dSentence: {
    grid: 'single', count: 3,
    render: (data) => mulPrincipleProblem(data, 'concept-layout', mulPrincipleRows(inlineMulSentence(data), 'mul-sentence'), 'mul-principle mul-principle-sentence'),
  },
};
