'use strict';

/**
 * 소수의 곱셈 · 나눗셈 템플릿
 */

import { fracD, numBlank } from '../helpers.js';
import { horizProblem, htmlProblem, fracStepProblemMultiLine } from './primitives.js';

/** '2.6' → { int: 26, places: 1 } / '3' → { int: 3, places: 0 } */
function decimalScaled(text) {
  const str = String(text);
  const point = str.indexOf('.');
  const places = point === -1 ? 0 : str.length - point - 1;
  return { int: Number(str.replace('.', '')), places };
}

/** 소수의 곱셈 — 분수로 바꾸어 계산하기 */
function inlineDecimalFracStep(num1, num2, ans) {
  const left = decimalScaled(num1);
  const right = decimalScaled(num2);
  const den = 10 ** (left.places + right.places);
  const asFrac = (term) => (term.places ? fracD(numBlank(term.int), 10 ** term.places) : term.int);
  const asNumer = (term) => (term.places ? numBlank(term.int) : term.int);

  return [
    `${num1} <span class="op-txt">×</span> ${num2}`,
    `<span class="eq-txt">=</span> ${asFrac(left)} <span class="op-txt">×</span> ${asFrac(right)}`,
    `<span class="eq-txt">=</span> ${fracD(`${asNumer(left)} × ${asNumer(right)}`, den)}`,
    `<span class="eq-txt">=</span> ${fracD(numBlank(left.int * right.int), den)} <span class="eq-txt">=</span> ${numBlank(ans)}`,
  ];
}

export const decimalTemplates = {
  /** 소수 곱셈 세로셈 격자 */
  decimalVertical: {
    grid: 'wide', count: 8,
    render: (data) => ({ kind: 'decimalVertical', ...data }),
    compact: ({ num1, num2, op, ans }) => horizProblem(`${num1} ${op} ${num2}`, numBlank(ans)),
  },

  /** 소수 곱셈 가로셈: 2.6 × 3 = □ */
  decimalHorizontal: {
    grid: 'practice', count: 15,
    render: ({ num1, num2, op, ans }) => horizProblem(`${num1} ${op} ${num2}`, numBlank(ans)),
  },

  /** 소수 곱셈 계산 과정 1 — 분수로 바꾸어 계산 */
  decimalFracStep: {
    grid: 'wide', count: 6,
    render: ({ num1, num2, ans }) => fracStepProblemMultiLine(inlineDecimalFracStep(num1, num2, ans), 'frac-mul-step decimal-frac-step'),
  },

  /** 소수 곱셈 계산 과정 2 — 자연수의 곱셈으로 계산 (세로셈) */
  decimalNaturalStep: {
    grid: 'wide', count: 8,
    render: (data) => {
      const left = decimalScaled(data.num1);
      const right = decimalScaled(data.num2);
      const factor = 10 ** (left.places + right.places);
      const natAns = String(left.int * right.int);
      return {
        kind: 'decimalNaturalStep',
        natural: { num1: String(left.int), num2: String(right.int), op: data.op, ans: natAns, workRows: data.workRows },
        decimal: { num1: data.num1, num2: data.num2, op: data.op, ans: data.ans, workAns: data.workAns, workRows: data.workRows },
        relationHtml: `${fracD(1, numBlank(factor))}<span class="decimal-natural-times">배</span>`,
      };
    },
  },

  /** 소수 곱셈 계산 과정 3 — 위 자연수 가로셈 / 아래 소수 가로셈 */
  decimalNaturalHorizontal: {
    grid: 'practice', count: 12,
    render: ({ num1, num2, op, ans }) => {
      const left = decimalScaled(num1);
      const right = decimalScaled(num2);
      const natAns = String(left.int * right.int);
      const row = (a, b, answer) => `
        <span class="dnh-num">${a}</span><span class="op-txt">${op}</span><span class="dnh-num">${b}</span>
        <span class="eq-txt">=</span><span class="dnh-ans">${numBlank(answer)}</span>`;
      return htmlProblem('decimal-natural-horiz', `
        ${row(left.int, right.int, natAns)}
        ${row(num1, num2, ans)}
      `, 'decimal-natural-horiz-item');
    },
  },

  /** 소수 나눗셈 세로셈 격자 */
  decimalLongDiv: {
    grid: 'wide', count: 6,
    render: (data) => ({ kind: 'decimalLongDiv', ...data }),
    compact: ({ dvnd, dvsr, quot }) => horizProblem(`${dvnd} \u00f7 ${dvsr}`, numBlank(quot)),
  },
};
