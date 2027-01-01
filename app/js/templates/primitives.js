'use strict';

/**
 * 저수준 문제 객체 생성 함수 & 단계 풀이 래퍼
 */

import {
  fracD, mixedD, formulaResultHtml, sameDenResultHtml,
} from '../helpers.js';

export function htmlProblem(layout, html, itemClass = '') {
  return { kind: 'html', layout, html, itemClass };
}

export function horizProblem(expression, answerHtml) {
  return htmlProblem('horiz-box', `${expression} = ${answerHtml}`);
}

export function conceptProblem(question, answerHtml, note = '') {
  return htmlProblem('concept-layout', `
    <div class="concept-card">
      <div class="concept-question">${question}</div>
      <div class="concept-answer">${answerHtml}</div>
      ${note ? `<div class="small-note">${note}</div>` : ''}
    </div>
  `);
}

export function modelCountProblem(modelHtml, answerHtml) {
  return htmlProblem('concept-layout', `
    <div class="concept-card model-count-card">
      <div class="concept-question">${modelHtml}</div>
      <div class="concept-answer">${answerHtml}</div>
    </div>
  `);
}

export function relationProblem(question, tableHtml, answerHtml = '', note = '') {
  return htmlProblem('relation-layout', `
    <div class="relation-card">
      <div class="relation-question">${question}</div>
      ${tableHtml}
      ${answerHtml ? `<div class="concept-answer">${answerHtml}</div>` : ''}
      ${note ? `<div class="small-note">${note}</div>` : ''}
    </div>
  `);
}

export function shapeProblem(svg, prompt, answerHtml, note = '') {
  return htmlProblem('shape-layout', `
    <div class="shape-card">
      ${svg}
      ${prompt ? `<div class="shape-question">${prompt}</div>` : ''}
      <div class="shape-answer">${answerHtml}</div>
      ${note ? `<div class="small-note">${note}</div>` : ''}
    </div>
  `);
}

/** 진단지용 한 줄 꼴: 식 = □ (풀이 단계 없이 최종 답만, 기약분수·대분수) */
export function compactFracProblem({ w1 = 0, n1, d1, w2 = 0, n2, d2, op }) {
  const left = w1 ? mixedD(w1, n1, d1) : fracD(n1, d1);
  const right = w2 ? mixedD(w2, n2, d2) : fracD(n2, d2);
  const a = (w1 * d1 + n1) * d2;
  const b = (w2 * d2 + n2) * d1;
  const num = op === '+' ? a + b : a - b;
  const opText = op === '+' ? '+' : '\u2212';
  return htmlProblem('frac-row', `${left} <span class="op-txt">${opText}</span> ${right} <span class="eq-txt">=</span> ${formulaResultHtml(num, d1 * d2)}`);
}

/** 분모 같은 분수 계산의 답: 4학년은 약분하지 않고, 5학년 총연습(reduce=true)은 약분 */
export function sameDenAnswerHtml(num, d, reduce) {
  return reduce ? formulaResultHtml(num, d) : sameDenResultHtml(num, d);
}

export function sameDenLine(left, opText, right, answerHtml) {
  return htmlProblem('frac-row', `${left} <span class="op-txt">${opText}</span> ${right} <span class="eq-txt">=</span> ${answerHtml}`);
}

export function fracStepProblem(stepsHtml, itemClass = '') {
  return htmlProblem('concept-layout', `
    <div class="concept-card">
      <div class="concept-answer frac-step-flow">${stepsHtml}</div>
    </div>
  `, itemClass);
}

export function fracStepProblemMultiLine(lines, itemClass = '') {
  const orderedLines = Array.isArray(lines)
    ? lines
    : ['line1', 'line2', 'line3', 'line4', 'line5', 'line6'].map((key) => lines[key]);
  const stepsHtml = orderedLines
    .filter(Boolean)
    .map((line) => `<span class="frac-step-line">${line}</span>`)
    .join(' ');
  return htmlProblem('concept-layout', `
    <div class="concept-card">
      <div class="concept-answer frac-step-flow">${stepsHtml}</div>
    </div>
  `, itemClass);
}

export function fracStepProblemRows(lines, itemClass = '') {
  const orderedLines = Array.isArray(lines)
    ? lines
    : ['line1', 'line2', 'line3', 'line4', 'line5', 'line6'].map((key) => lines[key]);
  const rowsHtml = orderedLines
    .filter(Boolean)
    .map((line) => `<div class="frac-step-row">${line}</div>`)
    .join('');
  return htmlProblem('concept-layout', `
    <div class="concept-card">
      <div class="concept-answer frac-step-rows">${rowsHtml}</div>
    </div>
  `, itemClass);
}

/** 그림(넓이 모델) + 여러 줄 풀이 */
export function areaModelProblem(svg, lines, itemClass = '') {
  const rowsHtml = lines
    .filter(Boolean)
    .map((line) => `<div class="frac-step-row">${line}</div>`)
    .join('');
  return htmlProblem('shape-layout', `
    <div class="shape-card">
      ${svg}
      <div class="shape-answer frac-step-rows">${rowsHtml}</div>
    </div>
  `, itemClass);
}
