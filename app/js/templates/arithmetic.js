'use strict';

/**
 * 자연수 사칙연산 · 혼합계산 · 가르기 · 나눗셈법 · 개념/관계/도형 · PDF 격자 템플릿
 */

import { numBlank, splitDiagramHtml } from '../helpers.js';
import { mixedCalcSteps } from '../generators/calc-steps.js';
import {
  htmlProblem, horizProblem, conceptProblem, relationProblem, shapeProblem,
  fracStepProblem,
} from './primitives.js';

function inlineMakeTenAdd(a, b) {
  const need = 10 - a;
  const remain = b - need;
  return `${a} <span class="op-txt">+</span> ${splitDiagramHtml(b, need, remain)} <span class="eq-txt">=</span> ${numBlank(a + b)}`;
}

function inlineTeenBorrow(a, b) {
  const ones = a % 10;
  return `${splitDiagramHtml(a, 10, ones)} <span class="op-txt">−</span> ${b} <span class="eq-txt">=</span> ${numBlank(a - b)}`;
}

function inline2d1dCarry(a, b) {
  const need = 10 - (a % 10);
  const remain = b - need;
  return `${a} <span class="op-txt">+</span> ${splitDiagramHtml(b, need, remain)} <span class="eq-txt">=</span> ${numBlank(a + b)}`;
}

function buildDivMethodHtml(a, b, mode) {
  const steps = [];
  let x = a, y = b;
  for (let d = 2; d <= Math.min(x, y); ) {
    if (x % d === 0 && y % d === 0) {
      steps.push({ divisor: d, vals: [x, y] });
      x = x / d; y = y / d;
    } else { d++; }
  }
  steps.push({ divisor: null, vals: [x, y] });

  const divisors = steps.filter((s) => s.divisor !== null).map((s) => s.divisor);
  const lastVals = steps[steps.length - 1].vals;
  const gcdVal = divisors.reduce((acc, d) => acc * d, 1);
  const lcmVal = gcdVal * lastVals[0] * lastVals[1];

  const answerLabel = mode === 'gcd' ? '최대공약수' : '최소공배수';
  const answerVal = mode === 'gcd' ? gcdVal : lcmVal;

  return `<div class="div-method div-method-split">
    <div class="div-method-left">
      <div class="div-method-row">
        <span class="div-method-paren">)</span>
        <span class="div-method-values"><span>${a}</span><span>${b}</span></span>
      </div>
      <div class="div-method-workspace"></div>
    </div>
    <div class="div-method-right">
      <div class="div-method-answer-label">${answerLabel}</div>
      <div class="div-method-answer-box">${numBlank(answerVal)}</div>
    </div>
  </div>`;
}

export const arithmeticTemplates = {
  /** 가로셈: expression = □ (또는 num1 op num2 = □) */
  horizontal: {
    grid: 'standard', count: 20,
    render: ({ expr, num1, num2, op, ans, unit }) => horizProblem(expr ?? `${num1} ${op} ${num2}`, numBlank(ans, unit || '')),
  },

  /** 자연수 혼합계산 계산 과정 — 한 번에 한 가지만 계산하며 줄을 바꿔 쓰기 */
  mixedCalcStep: {
    grid: 'concept', count: 10,
    compact: ({ expr, ans }) => horizProblem(expr, numBlank(ans)),
    render: ({ expr }) => {
      const rows = mixedCalcSteps(expr).map((tokens) => {
        const body = tokens.map(({ text, isResult }) => (isResult ? numBlank(text) : `<span>${text}</span>`)).join('');
        return `<span class="eq-txt">=</span><span class="mixed-calc-row">${body}</span>`;
      }).join('');
      return htmlProblem('mixed-calc-step', `<span></span><span class="mixed-calc-row">${expr}</span>${rows}`);
    },
  },

  /** 세로셈 (사칙연산) */
  vertical: {
    grid: 'standard', count: 20,
    render: (data) => ({ kind: 'vertical', num1: data.num1, num2: data.num2, op: data.op, ans: data.ans }),
  },

  /** 세로 나눗셈 */
  longDiv: {
    grid: 'divgrid', count: 9,
    render: (data) => ({ kind: 'longdiv', dvsr: data.dvsr, dvnd: data.dvnd, quot: data.quot, rem: data.rem }),
  },

  /** (한 자리)+(한 자리), 받아올림 — 가르기 풀이 (한 줄) */
  makeTenAddStep: {
    grid: 'practice', count: 15,
    render: ({ a, b }) => fracStepProblem(inlineMakeTenAdd(a, b)),
  },

  /** (십몇)−(몇), 받아내림 — 가르기 풀이 (한 줄) */
  teenBorrowStep: {
    grid: 'practice', count: 15,
    render: ({ a, b }) => fracStepProblem(inlineTeenBorrow(a, b)),
  },

  /** (두 자리)+(한 자리), 받아올림 — 가르기 풀이 (한 줄) */
  twoDigitOneDigitCarryStep: {
    grid: 'practice', count: 15,
    render: ({ a, b }) => fracStepProblem(inline2d1dCarry(a, b)),
  },

  /** 2학년 세로셈 + 가르기 빈 원 연습형 */
  verticalSplitPractice: {
    grid: 'standard', count: 12,
    render: ({ num1, num2, op, ans }) => htmlProblem('origin-vertical-practice', `
      <div class="origin-calc-wrapper">
        <div class="origin-calc-box has-diagram">
          <div class="origin-row">${num1}</div>
          <div class="origin-operator-row"><span>${op}</span><span>${num2}</span></div>
          <div class="origin-answer-row" data-ans="${ans}">${ans}</div>
        </div>
        <div class="origin-diagram-box">
          <svg class="origin-branch-lines" viewBox="0 0 20 40" aria-hidden="true">
            <line x1="0" y1="20" x2="20" y2="5"></line>
            <line x1="0" y1="20" x2="20" y2="35"></line>
          </svg>
          <div class="origin-cherry-inputs">
            <div class="origin-input-circle"></div>
            <div class="origin-input-circle"></div>
          </div>
        </div>
      </div>
    `),
    compact: ({ num1, num2, op, ans }) => horizProblem(`${num1} ${op} ${num2}`, numBlank(ans)),
  },

  /** 2학년 받아내림 10 표시 연습형 세로셈 */
  borrowPracticeV2: {
    grid: 'standard', count: 12,
    render: ({ num1, num2, ans }) => {
      const n1Tens = Math.floor(num1 / 10);
      const n1Units = num1 % 10;
      const n2Tens = Math.floor(num2 / 10);
      const n2Units = num2 % 10;
      const ansTens = Math.floor(ans / 10);
      const ansUnits = ans % 10;
      return htmlProblem('origin-borrow-v2', `
        <div class="origin-calc-layout-v2">
          <div class="origin-cell-v2" style="grid-column:3/4;">
            <div class="origin-borrow-box-v2" data-ans="10">10</div>
          </div>
          <div class="origin-red-bracket-v2"></div>
          <div class="origin-cell-v2" style="grid-column:2/3;">${n1Tens || ''}</div>
          <div class="origin-cell-v2" style="grid-column:3/4;">${n1Units}</div>
          <div class="origin-operator-v2 origin-cell-v2">−</div>
          <div class="origin-cell-v2" style="grid-column:2/3;">${n2Tens || ''}</div>
          <div class="origin-cell-v2" style="grid-column:3/4;">${n2Units}</div>
          <div class="origin-calc-line-v2"></div>
          <div class="origin-cell-v2 origin-answer-row-v2" style="grid-column:2/3;" data-ans="${ansTens || ''}">${ansTens || ''}</div>
          <div class="origin-cell-v2 origin-answer-row-v2" style="grid-column:3/4;" data-ans="${ansUnits}">${ansUnits}</div>
        </div>
      `);
    },
    compact: ({ num1, num2, ans }) => horizProblem(`${num1} \u2212 ${num2}`, numBlank(ans)),
  },

  /** 나눗셈법 (최대공약수/최소공배수 구하기) */
  divMethod: {
    grid: 'concept', count: 6,
    render: ({ a, b, mode }) => {
      const html = buildDivMethodHtml(a, b, mode);
      return htmlProblem('concept-layout', `<div class="concept-card">${html}</div>`);
    },
  },

  /** 개념 카드 (질문 + 답) */
  concept: {
    grid: 'concept', count: 10,
    render: ({ question, answer, note }) => conceptProblem(question, answer, note || ''),
  },

  /** 관계 테이블 */
  relation: {
    grid: 'concept', count: 10,
    render: ({ question, tableHtml, answer, note }) => relationProblem(question, tableHtml, answer || '', note || ''),
  },

  /** 도형 넓이/둘레 */
  shape: {
    grid: 'wide', count: 8,
    render: ({ svg, prompt, answer, note }) => shapeProblem(svg, prompt, answer, note || ''),
  },

  /** 자연수 세로셈 격자 (자릿수 칸 표 형태 — 4단계 PDF 레일 통합용) */
  pdfAddSub: {
    grid: 'standard', count: 20,
    render: (data) => ({ kind: 'pdfGrid', pdfType: 'addsub', ...data }),
    compact: ({ num1, num2, op, ans }) => horizProblem(`${num1} ${op} ${num2}`, numBlank(ans)),
  },
  pdfMulShort: {
    grid: 'standard', count: 15,
    render: (data) => ({ kind: 'pdfGrid', pdfType: 'mul_s', ...data }),
    compact: ({ num1, num2, ans }) => horizProblem(`${num1} \u00d7 ${num2}`, numBlank(ans)),
  },
  pdfMulLong: {
    grid: 'standard', count: 12,
    render: (data) => ({ kind: 'pdfGrid', pdfType: 'mul_l', ...data }),
    compact: ({ num1, num2, ans }) => horizProblem(`${num1} \u00d7 ${num2}`, numBlank(ans)),
  },
  pdfDiv: {
    grid: 'divgrid', count: 9,
    render: (data) => ({ kind: 'pdfGrid', pdfType: 'div', ...data }),
    compact: ({ dvsr, dvnd, quot, rem }) => {
      const ans = rem > 0 ? `${quot} \u2026 ${rem}` : quot;
      return horizProblem(`${dvnd} \u00f7 ${dvsr}`, numBlank(ans));
    },
  },
};
