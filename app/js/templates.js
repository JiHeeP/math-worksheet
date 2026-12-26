'use strict';

/**
 * 템플릿 시스템
 *
 * 템플릿 = "풀이 과정을 어떻게 보여줄지" 정의하는 재사용 가능한 객체
 *
 * 사용법:
 *   1) 템플릿 선택 (또는 직접 정의)
 *   2) 제너레이터는 순수 데이터만 반환
 *   3) 카탈로그에서 템플릿 + 제너레이터 연결
 *
 * 예시:
 *   학습지('진분수 덧셈', T.fracLcdStep, genFracAdd)
 *   → genFracAdd()가 {n1, d1, n2, d2, op:'+'} 반환
 *   → T.fracLcdStep.render(data)가 풀이 과정 HTML 생성
 */

import { gcd, lcm, simplify, josa } from './utils.js';
import {
  fracD, mixedD, numBlank, textBlank, symBlank, multiBlank,
  fracBlank, mixedBlank, formulaResultHtml, sameDenResultHtml,
  relationTableHtml, perimeterTriangleSvg, rectangleSvg,
  triangleSvg, parallelogramSvg, trapezoidSvg, rhombusSvg,
  unitGridSvg, splitDiagramHtml,
  fracAreaModelSvg, mixedAreaModelSvg, mulSplitAreaSvg, mixedCalcSteps,
} from './helpers.js';

/* ================================================================
   저수준: 문제 객체 생성 함수
   ================================================================ */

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

/**
 * 진단지용 한 줄 꼴: 식 = □ (풀이 단계 없이 최종 답만, 기약분수·대분수)
 * fracLcdStep / mixedImproperStep / mixedSeparateStep 데이터를 받는다.
 */
function compactFracProblem({ w1 = 0, n1, d1, w2 = 0, n2, d2, op }) {
  const left = w1 ? mixedD(w1, n1, d1) : fracD(n1, d1);
  const right = w2 ? mixedD(w2, n2, d2) : fracD(n2, d2);
  const a = (w1 * d1 + n1) * d2;
  const b = (w2 * d2 + n2) * d1;
  const num = op === '+' ? a + b : a - b;
  const opText = op === '+' ? '+' : '\u2212';
  return htmlProblem('frac-row', `${left} <span class="op-txt">${opText}</span> ${right} <span class="eq-txt">=</span> ${formulaResultHtml(num, d1 * d2)}`);
}

/** 분모 같은 분수 (4-2) 의 한 줄 꼴: 식 = □. 답은 약분하지 않는다 (helpers sameDenResultHtml). */
/** 분모 같은 분수 계산의 답: 4학년은 약분하지 않고, 5학년 총연습(reduce=true)은 약분 */
function sameDenAnswerHtml(num, d, reduce) {
  return reduce ? formulaResultHtml(num, d) : sameDenResultHtml(num, d);
}

function sameDenLine(left, opText, right, answerHtml) {
  return htmlProblem('frac-row', `${left} <span class="op-txt">${opText}</span> ${right} <span class="eq-txt">=</span> ${answerHtml}`);
}

function fracStepProblem(stepsHtml, itemClass = '') {
  return htmlProblem('concept-layout', `
    <div class="concept-card">
      <div class="concept-answer frac-step-flow">${stepsHtml}</div>
    </div>
  `, itemClass);
}

function fracStepProblemMultiLine(lines, itemClass = '') {
  const orderedLines = Array.isArray(lines)
    ? lines
    : ['line1', 'line2', 'line3', 'line4', 'line5', 'line6'].map((key) => lines[key]);
  // 각 줄을 .frac-step-line 으로 감싼다 (기본 display: contents 라 한 줄 흐름은 그대로.
  // 2열 배치 등에서 CSS 로 줄을 세로로 쌓을 때 사용)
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

function fracStepProblemRows(lines, itemClass = '') {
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
function areaModelProblem(svg, lines, itemClass = '') {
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

/* ================================================================
   중간 레벨: 풀이 과정 조립기 (step composers)
   ================================================================ */

function fracExpand(n, d, m) {
  return fracD(`${n} \u00d7 ${numBlank(m)}`, `${d} \u00d7 ${numBlank(m)}`);
}

function fracWithBlankDen(n, d) {
  return fracD(numBlank(n), numBlank(d));
}

function fracMulOperandHtml(term) {
  if (term.kind === 'int') return term.value;
  if (term.kind === 'mixed') return mixedD(term.w, term.n, term.d);
  return fracD(term.n, term.d);
}

function fracMulImproper(term) {
  if (term.kind === 'int') return { n: term.value, d: 1 };
  if (term.kind === 'mixed') return { n: (term.w * term.d) + term.n, d: term.d };
  return { n: term.n, d: term.d };
}

function fracMulConvertedHtml(term, improper) {
  if (term.kind === 'mixed') return fracBlank(improper.n, improper.d);
  return fracMulOperandHtml(term);
}

function fracMulProductHtml(left, right) {
  if (left.d === 1) {
    return fracD(`${numBlank(left.n)} \u00d7 ${numBlank(right.n)}`, right.d);
  }
  if (right.d === 1) {
    return fracD(`${numBlank(left.n)} \u00d7 ${numBlank(right.n)}`, left.d);
  }
  return fracD(`${numBlank(left.n)} \u00d7 ${numBlank(right.n)}`, `${numBlank(left.d)} \u00d7 ${numBlank(right.d)}`);
}

function fracDivReciprocal(term) {
  if (term.kind === 'int') return { n: 1, d: term.value };
  if (term.kind === 'mixed') {
    const imp = (term.w * term.d) + term.n;
    return { n: term.d, d: imp };
  }
  return { n: term.d, d: term.n };
}

function fracDivConvertedHtml(term, improper) {
  if (term.kind === 'int') return fracBlank(term.value, 1);
  if (term.kind === 'mixed') return fracBlank(improper.n, improper.d);
  return fracMulOperandHtml(term);
}

function fracDivReciprocalHtml(term, reciprocal) {
  if (term.kind === 'int' || term.kind === 'frac' || term.kind === 'mixed') {
    return fracBlank(reciprocal.n, reciprocal.d);
  }
  return fracD(reciprocal.n, reciprocal.d);
}

/** 분수의 곱셈 과정: 대분수는 가분수로 바꾸고, 분자끼리/분모끼리 곱함 */
function inlineFracMulStep(leftTerm, rightTerm) {
  const left = fracMulImproper(leftTerm);
  const right = fracMulImproper(rightTerm);
  const hasMixed = leftTerm.kind === 'mixed' || rightTerm.kind === 'mixed';
  const resultNum = left.n * right.n;
  const resultDen = left.d * right.d;

  const line1 = `${fracMulOperandHtml(leftTerm)} <span class="op-txt">×</span> ${fracMulOperandHtml(rightTerm)}`;
  const line2 = hasMixed
    ? `<span class="eq-txt">=</span> ${fracMulConvertedHtml(leftTerm, left)} <span class="op-txt">×</span> ${fracMulConvertedHtml(rightTerm, right)}`
    : `<span class="eq-txt">=</span> ${fracMulProductHtml(left, right)}`;
  const line3 = hasMixed
    ? `<span class="eq-txt">=</span> ${fracMulProductHtml(left, right)} <span class="eq-txt">=</span> ${formulaResultHtml(resultNum, resultDen)}`
    : `<span class="eq-txt">=</span> ${fracBlank(resultNum, resultDen)} <span class="eq-txt">=</span> ${formulaResultHtml(resultNum, resultDen)}`;

  return { line1, line2, line3 };
}

/* ── 소수의 곱셈 ── */

/** '2.6' → { int: 26, places: 1 } / '3' → { int: 3, places: 0 } */
function decimalScaled(text) {
  const str = String(text);
  const point = str.indexOf('.');
  const places = point === -1 ? 0 : str.length - point - 1;
  return { int: Number(str.replace('.', '')), places };
}

/**
 * 소수의 곱셈 — 분수로 바꾸어 계산하기
 * 예) 1.4 × 6 = □/10 × 6 = (□ × 6)/10 = □/10 = □
 *     0.3 × 1.4 = □/10 × □/10 = (□ × □)/100 = □/100 = □
 */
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

/** 분수의 나눗셈 과정: 나누는 수의 역수를 곱함 */
function inlineFracDivStep(leftTerm, rightTerm) {
  const left = fracMulImproper(leftTerm);
  const reciprocal = fracDivReciprocal(rightTerm);
  const needsConversion = leftTerm.kind !== 'frac' || rightTerm.kind !== 'frac';
  const resultNum = left.n * reciprocal.n;
  const resultDen = left.d * reciprocal.d;

  const line1 = `${fracMulOperandHtml(leftTerm)} <span class="op-txt">÷</span> ${fracMulOperandHtml(rightTerm)}`;
  const convertedLeft = needsConversion ? fracDivConvertedHtml(leftTerm, left) : fracMulOperandHtml(leftTerm);
  const line2 = `<span class="eq-txt">=</span> ${convertedLeft} <span class="op-txt">×</span> ${fracDivReciprocalHtml(rightTerm, reciprocal)}`;
  const line3 = `<span class="eq-txt">=</span> ${fracMulProductHtml(left, reciprocal)} <span class="eq-txt">=</span> ${formulaResultHtml(resultNum, resultDen)}`;

  return { line1, line2, line3 };
}

/**
 * (대분수)×(자연수), (자연수)×(대분수) — 자연수 부분과 진분수 부분을 따로 곱한 뒤 더함.
 * 예) 1 3/4 × 3 = (1 × 3) + (3/4 × 3) = 3 + 9/4 = 3 + 2 1/4 = 5 1/4
 */
function inlineMixedMulSeparate(leftTerm, rightTerm) {
  const mixedFirst = leftTerm.kind === 'mixed';
  const mixed = mixedFirst ? leftTerm : rightTerm;
  const intTerm = mixedFirst ? rightTerm : leftTerm;
  const { w, n, d } = mixed;
  const c = intTerm.value;
  const wholeProd = w * c;
  const fracNum = n * c;
  const times = '<span class="op-txt">×</span>';
  const eq = '<span class="eq-txt">=</span>';
  const pair = (mixedPart, intPart) => (mixedFirst ? `${mixedPart} ${times} ${intPart}` : `${intPart} ${times} ${mixedPart}`);

  const line1 = pair(mixedD(w, n, d), c);
  const line2 = `${eq} (${pair(numBlank(w), numBlank(c))}) + (${pair(fracBlank(n, d), numBlank(c))})`;
  const line3 = `${eq} ${numBlank(wholeProd)} + ${fracD(pair(numBlank(n), numBlank(c)), d)}`;
  let line4 = `${eq} ${numBlank(wholeProd)} + ${fracBlank(fracNum, d)}`;
  let line5 = '';

  const [sn, sd] = simplify(fracNum, d);
  if (sd === 1) {
    // 분수 부분이 자연수가 되는 경우: 3 + 6/6 = 3 + 1 = 4
    line5 = `${eq} ${numBlank(wholeProd)} + ${numBlank(sn)} ${eq} ${numBlank(wholeProd + sn)}`;
  } else if (sn > sd) {
    // 가분수 → 대분수로 바꾼 뒤 자연수끼리 더함
    const extra = Math.floor(sn / sd);
    const remain = sn % sd;
    line5 = `${eq} ${numBlank(wholeProd)} + ${mixedBlank(extra, remain, sd)} ${eq} ${mixedBlank(wholeProd + extra, remain, sd)}`;
  } else {
    line4 += ` ${eq} ${mixedBlank(wholeProd, sn, sd)}`;
  }
  return { line1, line2, line3, line4, line5 };
}

/** (진분수)×(진분수), (단위분수)×(단위분수) — 넓이 모델 그림 + 한 줄 풀이 */
function inlineFracAreaModel(leftTerm, rightTerm) {
  const { n: n1, d: d1 } = leftTerm;
  const { n: n2, d: d2 } = rightTerm;
  const num = n1 * n2;
  const den = d1 * d2;
  const [sn, sd] = simplify(num, den);
  const svg = fracAreaModelSvg(n1, d1, n2, d2);
  let line = `${fracD(n1, d1)} <span class="op-txt">×</span> ${fracD(n2, d2)} <span class="eq-txt">=</span> ${fracBlank(num, den)}`;
  if (sn !== num || sd !== den) {
    line += ` <span class="eq-txt">=</span> ${formulaResultHtml(num, den)}`;
  }
  return { svg, lines: [line] };
}

/** (대분수)×(대분수) — 넓이 모델 그림 + 대분수를 가분수로 나타내어 계산하는 풀이 */
function inlineMixedAreaModel(leftTerm, rightTerm) {
  const { w: w1, n: n1, d: d1 } = leftTerm;
  const { w: w2, n: n2, d: d2 } = rightTerm;
  const svg = mixedAreaModelSvg(w1, n1, d1, w2, n2, d2);
  const i1 = (w1 * d1) + n1;
  const i2 = (w2 * d2) + n2;
  const den = d1 * d2;
  const eq = '<span class="eq-txt">=</span>';
  const times = '<span class="op-txt">×</span>';
  // 교과서 그림처럼 가분수는 그림의 길이 라벨과 같게 보여 주고, 분자끼리 곱하는 과정과 결과를 빈칸으로 둔다.
  const line1 = `${mixedD(w1, n1, d1)} ${times} ${mixedD(w2, n2, d2)} ${eq} ${fracD(i1, d1)} ${times} ${fracD(i2, d2)}`;
  const line2 = `${eq} ${fracD(`${numBlank(i1)} × ${numBlank(i2)}`, `${d1} × ${d2}`)}`
    + ` ${eq} ${fracD(`<span class="blank-wide">${numBlank(i1 * i2)}</span>`, den)}`;
  const line3 = `${eq} ${formulaResultHtml(i1 * i2, den)}`;
  return { svg, lines: [line1, line2, line3] };
}

/** 진분수 통분 덧셈 과정 (1줄) */
function inlineFracAdd(n1, d1, n2, d2, showImproperResultStep = false) {
  const common = lcm(d1, d2);
  const m1 = common / d1, m2 = common / d2;
  const cn1 = n1 * m1, cn2 = n2 * m2;
  const total = cn1 + cn2;
  let s = `${fracD(n1, d1)} <span class="op-txt">+</span> ${fracD(n2, d2)}`;
  if (m1 !== 1 || m2 !== 1) {
    s += ` <span class="eq-txt">=</span> ${fracExpand(n1, d1, m1)} <span class="op-txt">+</span> ${fracExpand(n2, d2, m2)}`;
    s += ` <span class="eq-txt">=</span> ${fracWithBlankDen(cn1, common)} <span class="op-txt">+</span> ${fracWithBlankDen(cn2, common)}`;
  }
  if (showImproperResultStep && total >= common) {
    s += ` <span class="eq-txt">=</span> ${fracBlank(total, common)}`;
  }
  s += ` <span class="eq-txt">=</span> ${formulaResultHtml(total, common)}`;
  return s;
}

/** 진분수 통분 뺄셈 과정 (1줄) */
function inlineFracSub(n1, d1, n2, d2) {
  const common = lcm(d1, d2);
  const m1 = common / d1, m2 = common / d2;
  const cn1 = n1 * m1, cn2 = n2 * m2;
  const diff = cn1 - cn2;
  let s = `${fracD(n1, d1)} <span class="op-txt">\u2212</span> ${fracD(n2, d2)}`;
  if (m1 !== 1 || m2 !== 1) {
    s += ` <span class="eq-txt">=</span> ${fracExpand(n1, d1, m1)} <span class="op-txt">\u2212</span> ${fracExpand(n2, d2, m2)}`;
    s += ` <span class="eq-txt">=</span> ${fracWithBlankDen(cn1, common)} <span class="op-txt">\u2212</span> ${fracWithBlankDen(cn2, common)}`;
  }
  s += ` <span class="eq-txt">=</span> ${formulaResultHtml(diff, common)}`;
  return s;
}

/** 대분수 덧셈 - 가분수 변환 방식 */
function inlineMixedAddImproper(w1, n1, d1, w2, n2, d2, showImproperResultStep = false) {
  const imp1 = w1 * d1 + n1, imp2 = w2 * d2 + n2;
  const common = lcm(d1, d2);
  const m1 = common / d1, m2 = common / d2;
  const cn1 = imp1 * m1, cn2 = imp2 * m2;
  const total = cn1 + cn2;
  const lines = {
    line1: `${mixedD(w1, n1, d1)} <span class="op-txt">+</span> ${mixedD(w2, n2, d2)}`,
    line2: `<span class="eq-txt">=</span> ${fracD(numBlank(imp1), d1)} <span class="op-txt">+</span> ${fracD(numBlank(imp2), d2)}`,
    line3: `<span class="eq-txt">=</span> ${fracExpand(imp1, d1, m1)} <span class="op-txt">+</span> ${fracExpand(imp2, d2, m2)}`,
    line4: `<span class="eq-txt">=</span> ${fracWithBlankDen(cn1, common)} <span class="op-txt">+</span> ${fracWithBlankDen(cn2, common)}`,
    line5: `<span class="eq-txt">=</span> ${formulaResultHtml(total, common)}`,
  };
  if (showImproperResultStep) {
    lines.line5 = `<span class="eq-txt">=</span> ${fracBlank(total, common)}`;
    lines.line6 = `<span class="eq-txt">=</span> ${formulaResultHtml(total, common)}`;
  }
  return lines;
}

/** 대분수 덧셈 - 자연수/분수 따로 */
function inlineMixedAddSeparate(w1, n1, d1, w2, n2, d2) {
  const common = lcm(d1, d2);
  const m1 = common / d1, m2 = common / d2;
  const cn1 = n1 * m1, cn2 = n2 * m2;
  const fracSum = cn1 + cn2;
  const wholeSum = w1 + w2;

  const line1 = `${mixedD(w1, n1, d1)} <span class="op-txt">+</span> ${mixedD(w2, n2, d2)}`;
  const line2 = `<span class="eq-txt">=</span> (${numBlank(w1)} + ${numBlank(w2)}) + (${fracBlank(n1, d1)} <span class="op-txt">+</span> ${fracBlank(n2, d2)})`;
  const line3 = `<span class="eq-txt">=</span> ${numBlank(wholeSum)} + (${fracExpand(n1, d1, m1)} <span class="op-txt">+</span> ${fracExpand(n2, d2, m2)})`;

  let line4 = `<span class="eq-txt">=</span> ${numBlank(wholeSum)} + ${fracWithBlankDen(fracSum, common)}`;
  if (fracSum >= common) {
    const extraWhole = Math.floor(fracSum / common);
    const remain = fracSum % common;
    const finalWhole = wholeSum + extraWhole;
    if (remain === 0) {
      line4 += ` <span class="eq-txt">=</span> ${numBlank(finalWhole)}`;
    } else {
      const [sn, sd] = simplify(remain, common);
      line4 += ` <span class="eq-txt">=</span> ${mixedBlank(finalWhole, sn, sd)}`;
    }
  } else {
    const [sn, sd] = simplify(fracSum, common);
    line4 += ` <span class="eq-txt">=</span> ${mixedBlank(wholeSum, sn, sd)}`;
  }
  return { line1, line2, line3, line4 };
}

/** 대분수 뺄셈 - 가분수 변환 방식 */
function inlineMixedSubImproper(w1, n1, d1, w2, n2, d2, showImproperResultStep = false) {
  const imp1 = w1 * d1 + n1, imp2 = w2 * d2 + n2;
  const common = lcm(d1, d2);
  const m1 = common / d1, m2 = common / d2;
  const cn1 = imp1 * m1, cn2 = imp2 * m2;
  const diff = cn1 - cn2;
  const lines = {
    line1: `${mixedD(w1, n1, d1)} <span class="op-txt">\u2212</span> ${mixedD(w2, n2, d2)}`,
    line2: `<span class="eq-txt">=</span> ${fracD(numBlank(imp1), d1)} <span class="op-txt">\u2212</span> ${fracD(numBlank(imp2), d2)}`,
    line3: `<span class="eq-txt">=</span> ${fracExpand(imp1, d1, m1)} <span class="op-txt">\u2212</span> ${fracExpand(imp2, d2, m2)}`,
    line4: `<span class="eq-txt">=</span> ${fracWithBlankDen(cn1, common)} <span class="op-txt">\u2212</span> ${fracWithBlankDen(cn2, common)}`,
    line5: `<span class="eq-txt">=</span> ${formulaResultHtml(diff, common)}`,
  };
  if (showImproperResultStep) {
    lines.line5 = `<span class="eq-txt">=</span> ${fracBlank(diff, common)}`;
    lines.line6 = `<span class="eq-txt">=</span> ${formulaResultHtml(diff, common)}`;
  }
  return lines;
}

/** 대분수 뺄셈 - 자연수/분수 따로 */
function inlineMixedSubSeparate(w1, n1, d1, w2, n2, d2) {
  const common = lcm(d1, d2);
  const m1 = common / d1, m2 = common / d2;
  const cn1 = n1 * m1, cn2 = n2 * m2;

  const line1 = `${mixedD(w1, n1, d1)} <span class="op-txt">\u2212</span> ${mixedD(w2, n2, d2)}`;
  const line2 = `<span class="eq-txt">=</span> (${numBlank(w1)} \u2212 ${numBlank(w2)}) + (${fracBlank(n1, d1)} <span class="op-txt">\u2212</span> ${fracBlank(n2, d2)})`;
  const line3 = `<span class="eq-txt">=</span> ${numBlank(w1 - w2)} + (${fracExpand(n1, d1, m1)} <span class="op-txt">\u2212</span> ${fracExpand(n2, d2, m2)})`;
  let line4, line5;

  if (cn1 >= cn2) {
    const fracDiff = cn1 - cn2;
    const wholeDiff = w1 - w2;
    line4 = `<span class="eq-txt">=</span> ${numBlank(wholeDiff)} + ${fracWithBlankDen(fracDiff, common)}`;
    if (fracDiff === 0) {
      line5 = `<span class="eq-txt">=</span> ${numBlank(wholeDiff)}`;
    } else {
      const [sn, sd] = simplify(fracDiff, common);
      if (wholeDiff === 0) {
        line5 = `<span class="eq-txt">=</span> ${fracBlank(sn, sd)}`;
      } else {
        line5 = `<span class="eq-txt">=</span> ${mixedBlank(wholeDiff, sn, sd)}`;
      }
    }
  } else {
    const borrowedN1 = cn1 + common;
    const fracDiff = borrowedN1 - cn2;
    const wholeDiff = w1 - w2 - 1;
    line4 = `<span class="eq-txt">=</span> ${numBlank(wholeDiff)} + (${fracWithBlankDen(borrowedN1, common)} <span class="op-txt">\u2212</span> ${fracWithBlankDen(cn2, common)})`;
    line5 = `<span class="eq-txt">=</span> ${numBlank(wholeDiff)} + ${fracWithBlankDen(fracDiff, common)}`;
    if (fracDiff === 0) {
      line5 += ` <span class="eq-txt">=</span> ${numBlank(wholeDiff)}`;
    } else {
      const [sn, sd] = simplify(fracDiff, common);
      if (wholeDiff === 0) {
        line5 += ` <span class="eq-txt">=</span> ${fracBlank(sn, sd)}`;
      } else {
        line5 += ` <span class="eq-txt">=</span> ${mixedBlank(wholeDiff, sn, sd)}`;
      }
    }
  }
  return { line1, line2, line3, line4, line5 };
}

/* ── 분모 같은 분수 받아올림/받아내림 단계 풀이 (4-2용) ── */

/** (진분수)+(진분수), 합이 1 이상 — 가분수 → 대분수 변환 단계 */
function inlineSameFracAddGe1(a, b, d, reduce = false) {
  const sum = a + b;
  let s = `${fracD(a, d)} <span class="op-txt">+</span> ${fracD(b, d)}`;
  s += ` <span class="eq-txt">=</span> ${fracD(numBlank(sum), d)}`;
  s += ` <span class="eq-txt">=</span> ${sameDenAnswerHtml(sum, d, reduce)}`;
  return s;
}

/** 1 − (진분수): 1 = d/d 변환 단계. 4-2 는 약분하지 않고, 5학년 총연습만 reduce=true 로 약분 */
function inline1MinusFrac(n, d, reduce = false) {
  let s = `1 <span class="op-txt">−</span> ${fracD(n, d)}`;
  s += ` <span class="eq-txt">=</span> ${fracBlank(d, d)} <span class="op-txt">−</span> ${fracD(n, d)}`;
  s += ` <span class="eq-txt">=</span> ${sameDenAnswerHtml(d - n, d, reduce)}`;
  return s;
}

/** (자연수) − (진분수): 자연수에서 1 받아내림 */
/** 분모 같은 분수, 받아올림·받아내림 없는 한 줄 풀이 (sameFracMixed 용) */
function inlineSameFracOneLine({ type, a, b, w1, n1, w2, n2, d }) {
  const op = (sym) => ` <span class="op-txt">${sym}</span> `;
  const eq = ' <span class="eq-txt">=</span> ';
  if (type === 'addLt1') return `${fracD(a, d)}${op('+')}${fracD(b, d)}${eq}${formulaResultHtml(a + b, d)}`;
  if (type === 'subFrac') return `${fracD(a, d)}${op('−')}${fracD(b, d)}${eq}${formulaResultHtml(a - b, d)}`;
  if (type === 'mixedAddNoCarry') {
    return `${mixedD(w1, n1, d)}${op('+')}${mixedD(w2, n2, d)}${eq}${formulaResultHtml((w1 + w2) * d + n1 + n2, d)}`;
  }
  if (type === 'mixedSubNoBorrow') {
    return `${mixedD(w1, n1, d)}${op('−')}${mixedD(w2, n2, d)}${eq}${formulaResultHtml((w1 - w2) * d + n1 - n2, d)}`;
  }
  throw new Error(`sameFracMixed: 알 수 없는 유형 ${type}`);
}

function inlineIntMinusFrac(w, n, d, reduce = false) {
  let s = `${w} <span class="op-txt">−</span> ${fracD(n, d)}`;
  s += ` <span class="eq-txt">=</span> ${mixedBlank(w - 1, d, d)} <span class="op-txt">−</span> ${fracD(n, d)}`;
  s += ` <span class="eq-txt">=</span> ${sameDenAnswerHtml(w * d - n, d, reduce)}`;
  return s;
}

/** (자연수) − (대분수): 자연수에서 1 받아내림 */
function inlineIntMinusMixed(w, wm, n, d) {
  const wholeDiff = w - wm - 1;
  let s = `${w} <span class="op-txt">−</span> ${mixedD(wm, n, d)}`;
  s += ` <span class="eq-txt">=</span> ${mixedBlank(w - 1, d, d)} <span class="op-txt">−</span> ${mixedD(wm, n, d)}`;
  if (wholeDiff === 0) {
    s += ` <span class="eq-txt">=</span> ${fracBlank(d - n, d)}`;
  } else {
    s += ` <span class="eq-txt">=</span> ${mixedBlank(wholeDiff, d - n, d)}`;
  }
  return s;
}

/** 분모 같은 (대분수)+(대분수), 받아올림 있음 — 자연수·분수 따로 */
function inlineSameMixedAddCarry(w1, n1, w2, n2, d, reduce = false) {
  const fracSum = n1 + n2;
  const wholeSum = w1 + w2;

  const line1 = `${mixedD(w1, n1, d)} <span class="op-txt">+</span> ${mixedD(w2, n2, d)}`;
  const line2 = `<span class="eq-txt">=</span> (${numBlank(w1)} + ${numBlank(w2)}) + (${fracD(n1, d)} <span class="op-txt">+</span> ${fracD(n2, d)})`;
  let line3 = `<span class="eq-txt">=</span> ${numBlank(wholeSum)} + ${fracD(numBlank(fracSum), d)}`;
  line3 += ` <span class="eq-txt">=</span> ${sameDenAnswerHtml(wholeSum * d + fracSum, d, reduce)}`;
  return { line1, line2, line3 };
}

/** 분모 같은 (대분수)−(대분수), 받아내림 있음 — 자연수·분수 따로 */
function inlineSameMixedSubBorrow(w1, n1, w2, n2, d, reduce = false) {
  const borrowedN1 = n1 + d;
  const fracDiff = borrowedN1 - n2;
  const wholeDiff = w1 - w2 - 1;

  const line1 = `${mixedD(w1, n1, d)} <span class="op-txt">−</span> ${mixedD(w2, n2, d)}`;
  const line2 = `<span class="eq-txt">=</span> (${numBlank(w1 - 1)} − ${numBlank(w2)}) + (${fracD(numBlank(borrowedN1), d)} <span class="op-txt">−</span> ${fracD(n2, d)})`;
  let line3 = `<span class="eq-txt">=</span> ${numBlank(wholeDiff)} + ${fracD(numBlank(fracDiff), d)}`;
  line3 += ` <span class="eq-txt">=</span> ${sameDenAnswerHtml(wholeDiff * d + fracDiff, d, reduce)}`;
  return { line1, line2, line3 };
}

/* ── 1·2학년 받아올림/내림 가르기 풀이 (원본 PoC 단일 라인 형식) ── */

/** (한 자리)+(한 자리), 받아올림 — 두 번째 수 가르기, 한 줄. */
function inlineMakeTenAdd(a, b) {
  const need = 10 - a;
  const remain = b - need;
  return `${a} <span class="op-txt">+</span> ${splitDiagramHtml(b, need, remain)} <span class="eq-txt">=</span> ${numBlank(a + b)}`;
}

/** (십몇)−(몇), 받아내림 — 첫 번째 수를 10과 일의 자리로 가르기, 한 줄. */
function inlineTeenBorrow(a, b) {
  const ones = a % 10;
  return `${splitDiagramHtml(a, 10, ones)} <span class="op-txt">−</span> ${b} <span class="eq-txt">=</span> ${numBlank(a - b)}`;
}

/** (두 자리)+(한 자리), 받아올림 — 두 번째 수 가르기, 한 줄. */
function inline2d1dCarry(a, b) {
  const need = 10 - (a % 10);
  const remain = b - need;
  return `${a} <span class="op-txt">+</span> ${splitDiagramHtml(b, need, remain)} <span class="eq-txt">=</span> ${numBlank(a + b)}`;
}

/** 나눗셈법 (최대공약수/최소공배수) */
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

  const divisors = steps.filter(s => s.divisor !== null).map(s => s.divisor);
  const lastVals = steps[steps.length - 1].vals;
  const gcdVal = divisors.reduce((acc, d) => acc * d, 1);
  const lcmVal = gcdVal * lastVals[0] * lastVals[1];

  const answerLabel = mode === 'gcd' ? '최대공약수' : '최소공배수';
  const answerVal = mode === 'gcd' ? gcdVal : lcmVal;

  // 시트 제목에 이미 "최대공약수" 또는 "최소공배수"가 있으므로
  // 개별 문제에는 두 수만 표시 (div-method-row 의 values 가 그 역할).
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

/* ── (두 자리 수) × (두 자리 수) 곱셈의 원리 (3-2 1단원, 5-2 곱셈 총연습) ──
   데이터: { a, b, tens, ones }  예) a=25, b=35 → tens=3, ones=5
   부분곱: a×ones(125), a×tens×10(750) — 둘째 줄의 0은 한 개만. */

function mulParts({ a, tens, ones }) {
  const tensValue = tens * 10;
  const onesProduct = a * ones;          // 25 × 5  = 125
  const tensDigitProduct = a * tens;     // 25 × 3  = 75
  const tensProduct = tensDigitProduct * 10; // 25 × 30 = 750
  return { tensValue, onesProduct, tensDigitProduct, tensProduct, total: onesProduct + tensProduct };
}

const MUL = '<span class="op-txt">×</span>';
const EQ = '<span class="eq-txt">=</span>';
const PLUS = '<span class="op-txt">+</span>';

/** 곱셈 원리 문항 객체 — 한 장 안의 중복 검사는 '곱해지는 수 × 곱하는 수' 식으로 한다. */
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

/**
 * 곱셈 세로셈 칸 (자릿값 칸을 맞춘 표)
 *   rows: [{ value, answer, label }] — 부분곱 줄들. answer=true 이면 학생이 쓰는 칸(정답 보기에서만 보임)
 *   total: { value, answer }
 */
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

/** ① (두 자리 수) × (몇십): 25 × 3 = 75 → 25 × 30 = 75 × 10 = 750 */
function inlineMulTens(data) {
  const { a, tens } = data;
  const { tensValue, tensDigitProduct, tensProduct } = mulParts(data);
  return [
    `${a} ${MUL} ${tens} ${EQ} ${numBlank(tensDigitProduct)}`,
    `${a} ${MUL} ${tensValue} ${EQ} ${numBlank(tensDigitProduct)} ${MUL} ${numBlank(10)} ${EQ} ${numBlank(tensProduct)}`,
  ];
}

/** ② 넓이 그림: ㉮ = a × 몇십, ㉯ = a × 몇, 전체 = ㉮ + ㉯ */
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

/** ③ 자릿값으로 갈라서: 25×35 = 25×5 + 25×30 */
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

/** ④ 세로셈 두 줄: 둘째 줄은 a × 몇십 (끝의 0까지 쓴다) */
function mulVerticalPartialHtml(data) {
  const { a, b, ones } = data;
  const { tensValue, onesProduct, tensProduct, total } = mulParts(data);
  return mulColumnTable(a, b, [
    { value: onesProduct, answer: true, label: `← ${a} × ${numBlank(ones)}` },
    { value: tensProduct, answer: true, label: `← ${a} × ${numBlank(tensValue)}` },
  ], { value: total, answer: true });
}

/** ⑤ 틀린 풀이 고치기: 왼쪽 틀린 세로셈(그대로 보여 줌) + 오른쪽 바르게 고치기 */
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

/** ⑥ 문장으로 설명하기 — 개념 연결 순서(가르기 → 나누어 곱하기 → ×10 → 더하기)가 박힌 빈칸 문장틀 */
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

/* ── 분수의 곱셈 집중 연습 (5-2 2단원) ── */

/** 한 장 안의 중복 검사는 식 자체로 한다 (작은 수를 쓰므로 숫자 하나하나로 보면 금방 바닥난다). */
function fracFocusProblem({ left, right }, html, itemClass) {
  const key = (term) => { const f = fracMulImproper(term); return `${f.n}/${f.d}`; };
  const pair = [key(left), key(right)].sort().join('x');
  return { ...htmlProblem('concept-layout', html, `frac-focus ${itemClass}`), uniqueKeys: [`fracfocus:${pair}`] };
}

/** 여러 줄로 풀어 쓴 답 칸. 칸 크기로 답의 꼴(자연수·대분수)이 드러나지 않게 늘 같은 크기로 둔다. */
function fracFocusAnswer(num, den) {
  const [n, d] = simplify(num, den);
  const whole = Math.floor(n / d);
  const remain = n % d;
  const text = [whole || '', remain ? `${remain}/${d}` : ''].filter(Boolean).join(' ');
  let html = String(whole);
  if (remain) html = whole ? mixedD(whole, remain, d) : fracD(remain, d);
  return `<div class="frac-focus-answer">답 <span class="frac-focus-answer-box" data-ans="${text}"><span>${html}</span></span></div>`;
}

/** 약분하는 수: 원래 수를 긋고 옆에 작게 새 수를 쓴다. 약분하지 않는 수는 그대로. */
function fracFocusCut(value, reduced, blank) {
  const show = blank ? numBlank : (v) => v;
  if (value === reduced) return show(value);
  const small = blank ? numBlank(reduced) : reduced;
  return `<span class="frac-cut"><span class="frac-cut-old">${show(value)}</span><span class="frac-cut-new">${small}</span></span>`;
}

/** 두 수를 곱하기 전에 엇갈려 약분한 결과 (각 분수가 기약분수일 때 이것으로 충분) */
function fracFocusReduce(leftTerm, rightTerm) {
  const left = fracMulImproper(leftTerm);
  const right = fracMulImproper(rightTerm);
  const g1 = gcd(left.n, right.d);
  const g2 = gcd(right.n, left.d);
  return {
    left, right,
    n1: left.n / g1, d2: right.d / g1,
    n2: right.n / g2, d1: left.d / g2,
  };
}

/** 보기(blank=false)·빈칸(blank=true) 풀이 줄: { math, note } */
function inlineFracFocusSteps(leftTerm, rightTerm, blank) {
  const { left, right, n1, n2, d1, d2 } = fracFocusReduce(leftTerm, rightTerm);
  const show = blank ? numBlank : (v) => v;
  const num = n1 * n2;
  const den = d1 * d2;
  const steps = [];
  const isMixed = leftTerm.kind === 'mixed';

  if (isMixed) {
    const converted = (f, n, d) => fracD(fracFocusCut(f.n, n, blank), fracFocusCut(f.d, d, blank));
    steps.push({
      math: `${EQ} ${converted(left, n1, d1)} ${MUL} ${converted(right, n2, d2)}`,
      note: '가분수로 바꾸고 약분해요',
    });
    steps.push({
      math: `${EQ} ${fracD(`${show(n1)} × ${show(n2)}`, `${show(d1)} × ${show(d2)}`)}`,
      note: '분자끼리, 분모끼리 곱해요',
    });
  } else {
    const top = `${fracFocusCut(left.n, n1, blank)} × ${fracFocusCut(right.n, n2, blank)}`;
    const isInt = rightTerm.kind === 'int';
    const bottom = isInt
      ? fracFocusCut(left.d, d1, blank)
      : `${fracFocusCut(left.d, d1, blank)} × ${fracFocusCut(right.d, d2, blank)}`;
    steps.push({
      math: `${EQ} ${fracD(top, bottom)}`,
      note: isInt ? '자연수는 분자에만 곱하고, 약분해요' : '분자끼리, 분모끼리 곱하고, 약분해요',
    });
  }

  let result = `${EQ} `;
  if (den === 1) {
    result += show(num);
  } else {
    result += fracD(show(num), show(den));
    if (num > den) {
      result += ` ${EQ} ${blank ? mixedBlank(Math.floor(num / den), num % den, den) : mixedD(Math.floor(num / den), num % den, den)}`;
    }
  }
  steps.push({ math: result, note: den > 1 && num > den ? '대분수로 바꿔요' : '' });
  return steps;
}

const FRAC_FOCUS_PHASES = { example: '보기', blank: '빈칸 채우기', solo: '혼자 풀기' };

function fracFocusGuidedHtml({ left, right, phase }) {
  const expr = `${fracMulOperandHtml(left)} ${MUL} ${fracMulOperandHtml(right)}`;
  const tag = `<div class="frac-focus-tag">${FRAC_FOCUS_PHASES[phase]}</div>`;
  if (phase === 'solo') {
    const a = fracMulImproper(left);
    const b = fracMulImproper(right);
    return `${tag}<div class="frac-focus-rows"><div class="frac-focus-row">${expr} ${EQ}</div></div>${fracFocusAnswer(a.n * b.n, a.d * b.d)}`;
  }
  const isExample = phase === 'example';
  const rows = inlineFracFocusSteps(left, right, !isExample)
    .map(({ math, note }) => `<div class="frac-focus-row">${math}${isExample && note ? `<span class="frac-focus-note">${note}</span>` : ''}</div>`)
    .join('');
  return `${tag}<div class="frac-focus-rows"><div class="frac-focus-row">${expr}</div>${rows}</div>`;
}

/** 틀린 풀이의 줄들 + 까닭·바르게 하는 방법 문장(정답 보기용) */
function fracFocusError({ left: leftTerm, right: rightTerm, errorType }) {
  const left = fracMulImproper(leftTerm);
  const right = fracMulImproper(rightTerm);
  const num = left.n * right.n;
  const den = left.d * right.d;

  if (errorType === 'denominatorToo') {
    const c = rightTerm.value;
    return {
      lines: [fracD(`${left.n} × ${c}`, `${left.d} × ${c}`), fracD(num, left.d * c)],
      reason: `자연수 ${c}${josa.eulReul(c)} 분모에도 곱했어요.`,
      fix: `자연수 ${c}${josa.eulReul(c)} 분자에만 곱해요.`,
    };
  }
  if (errorType === 'sameSide') {
    const g = gcd(left.n, right.n);
    const n1 = left.n / g;
    const n2 = right.n / g;
    return {
      lines: [
        fracD(`${fracFocusCut(left.n, n1, false)} × ${fracFocusCut(right.n, n2, false)}`, `${left.d} × ${right.d}`),
        fracD(n1 * n2, den),
      ],
      reason: `분자 ${left.n}${josa.gwaWa(left.n)} 분자 ${right.n}${josa.eulReul(right.n)} 약분했어요.`,
      fix: '약분은 분자와 분모를 같은 수로 나누어요.',
    };
  }
  if (errorType === 'partsOnly') {
    const whole = leftTerm.w * rightTerm.w;
    const [pn, pd] = simplify(leftTerm.n * rightTerm.n, den);
    return {
      lines: [
        `(${leftTerm.w} × ${rightTerm.w}) ${PLUS} (${fracD(leftTerm.n, leftTerm.d)} × ${fracD(rightTerm.n, rightTerm.d)})`,
        mixedD(whole, pn, pd),
      ],
      reason: '자연수는 자연수끼리, 분수는 분수끼리만 곱했어요.',
      fix: '대분수를 가분수로 바꾼 다음 곱해요.',
    };
  }
  if (errorType === 'notReduced') {
    const g = gcd(num, den);
    const product = rightTerm.kind === 'int'
      ? fracD(`${left.n} × ${right.n}`, left.d)
      : fracD(`${left.n} × ${right.n}`, `${left.d} × ${right.d}`);
    return {
      unfinished: true,
      lines: [product, fracD(num, den)],
      reason: '약분을 하지 않았어요.',
      fix: `분자와 분모를 ${g}${josa.euroRo(g)} 나누어 약분해요.`,
    };
  }
  throw new Error(`fracFocusErrorFix: 알 수 없는 유형 ${errorType}`);
}

function fracFocusErrorFixHtml(data) {
  const expr = `${fracMulOperandHtml(data.left)} ${MUL} ${fracMulOperandHtml(data.right)}`;
  const { lines, reason, fix, unfinished } = fracFocusError(data);
  const a = fracMulImproper(data.left);
  const b = fracMulImproper(data.right);
  const sentence = (lead, text) => (
    `<div class="frac-focus-sentence"><span>${lead}</span><span class="frac-focus-line" data-ans="${text}">${text}</span></div>`
  );
  // 약분만 빠진 풀이는 값이 맞으므로 '틀린 풀이'(✗)라고 하지 않는다.
  return `<div class="frac-focus-fix">
    <div class="frac-focus-work">
      <div class="frac-focus-tag">${unfinished ? '△ 덜 끝난 풀이' : '✗ 틀린 풀이'}</div>
      <div class="frac-focus-rows">
        <div class="frac-focus-row">${expr}</div>
        <div class="frac-focus-row frac-focus-wrong">${lines.map((line) => `<span class="frac-focus-chunk">${EQ} ${line}</span>`).join('')}</div>
      </div>
    </div>
    <div class="frac-focus-work">
      <div class="frac-focus-tag">바르게 풀기</div>
      <div class="frac-focus-rows"><div class="frac-focus-row">${expr} ${EQ}</div></div>
      ${fracFocusAnswer(a.n * b.n, a.d * b.d)}
    </div>
    ${sentence('이 풀이는', reason)}
    ${sentence('바르게 하려면', fix)}
  </div>`;
}

/* ================================================================
   고수준: 템플릿 정의
   ================================================================

   각 템플릿은 { grid, count, render(data) } 형태.
   - grid: 기본 그리드 레이아웃 키
   - count: 한 장당 기본 문제 수
   - render(data): 제너레이터 데이터 → 문제 객체 변환
*/

export const T = {
  /** 가로셈: expression = □ */
  horizontal: {
    grid: 'standard', count: 20,
    render: ({ expr, ans, unit }) => horizProblem(expr, numBlank(ans, unit || '')),
  },

  /**
   * 자연수 혼합계산 계산 과정 — 한 번에 한 가지만 계산하며 줄을 바꿔 쓰기
   *   48 + 3 × 3 − 32 ÷ 8
   *   = 48 + □ − 32 ÷ 8
   *   = 48 + □ − □
   *   = □ − □
   *   = □
   * 앞줄에서 구한 수는 다음 줄에서도 빈칸으로 두어 답이 드러나지 않게 한다.
   */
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

  /** 소수 곱셈 세로셈 격자 */
  decimalVertical: {
    grid: 'wide', count: 8,
    render: (data) => ({ kind: 'decimalVertical', ...data }),
    // 진단지에서는 격자 대신 한 줄 식으로 (2.6 × 3 = □)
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

  /**
   * 소수 곱셈 계산 과정 2 — 자연수의 곱셈으로 계산
   * 왼쪽: 자연수 세로셈(26 × 3), 가운데: 1/□ 배 →, 오른쪽: 소수 세로셈(2.6 × 3)
   * 가운데 배율은 두 곱(78 → 7.8)의 관계: 소수 자릿수 합이 1이면 1/10, 2이면 1/100
   */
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

  /**
   * 소수 곱셈 계산 과정 3 — 자연수 곱셈 가로셈을 위에, 원래 식을 아래에
   * 예)  26 × 3 = □
   *     2.6 × 3 = □
   * 두 줄의 같은 자리(곱하는 수, = , 답)를 세로로 맞춰 자연수 곱 → 소수점 찍기를 반복 연습
   */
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
    // 진단지에서는 격자 대신 한 줄 식으로 (27.2 ÷ 8 = □)
    compact: ({ dvnd, dvsr, quot }) => horizProblem(`${dvnd} \u00f7 ${dvsr}`, numBlank(quot)),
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

  /** 분수 비교 (분모 같은) */
  fracCompare: {
    grid: 'practice', count: 15,
    render: ({ left, right, leftVal, rightVal }) =>
      htmlProblem('frac-row', `${left} ${symBlank(leftVal > rightVal ? '>' : '<')} ${right}`),
  },

  /** 크기가 같은 분수를 보기에서 찾아 쓰기: 2/3 = □/□, 보기 4개 */
  equivFracChoice: {
    grid: 'practice', count: 15,
    render: ({ n, d, answer, choices }) => htmlProblem('equiv-choice', `
      <div class="equiv-choice-main">${fracD(n, d)} <span class="eq-txt">=</span> ${fracBlank(answer.n, answer.d)}</div>
      <div class="equiv-choice-box">${choices.map((choice) => fracD(choice.n, choice.d)).join('')}</div>
    `),
  },

  /** 분수 변환 (가분수 ↔ 대분수) */
  fracConvert: {
    grid: 'practice', count: 15,
    render: (data) => htmlProblem('frac-row', data.html),
  },

  /** 분수 통분 연산 - 진분수 (1줄 풀이) */
  fracLcdStep: {
    grid: 'wide', count: 6,
    compact: (data) => compactFracProblem(data),
    render: ({ n1, d1, n2, d2, op, showImproperResultStep }) => {
      const steps = op === '+'
        ? inlineFracAdd(n1, d1, n2, d2, showImproperResultStep)
        : inlineFracSub(n1, d1, n2, d2);
      return fracStepProblem(steps);
    },
  },

  /** 대분수 연산 - 가분수 변환 방식 (1줄) */
  mixedImproperStep: {
    grid: 'wide', count: 6,
    compact: (data) => compactFracProblem(data),
    render: ({ w1, n1, d1, w2, n2, d2, op, showImproperResultStep }) => {
      const lines = op === '+'
        ? inlineMixedAddImproper(w1, n1, d1, w2, n2, d2, showImproperResultStep)
        : inlineMixedSubImproper(w1, n1, d1, w2, n2, d2, showImproperResultStep);
      return fracStepProblemMultiLine(lines);
    },
  },

  /** 대분수 연산 - 자연수/분수 따로 */
  mixedSeparateStep: {
    grid: 'wide', count: 6,
    compact: (data) => compactFracProblem(data),
    render: ({ w1, n1, d1, w2, n2, d2, op }) => {
      const lines = op === '+'
        ? inlineMixedAddSeparate(w1, n1, d1, w2, n2, d2)
        : inlineMixedSubSeparate(w1, n1, d1, w2, n2, d2);
      return fracStepProblemRows(lines, 'mixed-separate-step');
    },
  },

  /** 분모 같은 (진분수)+(진분수), 합 ≥ 1 — 가분수→대분수 변환 단계 */
  sameFracAddGe1Step: {
    grid: 'wide', count: 6,
    compact: ({ a, b, d, reduce }) => sameDenLine(fracD(a, d), '+', fracD(b, d), sameDenAnswerHtml(a + b, d, reduce)),
    render: ({ a, b, d, reduce }) => fracStepProblem(inlineSameFracAddGe1(a, b, d, reduce)),
  },

  /**
   * 분모 같은 분수의 덧셈·뺄셈 유형 섞기 (5-2 분수 총연습)
   * 제너레이터가 { type, ...data } 를 주면 유형에 맞는 풀이로 그린다.
   *   받아올림·받아내림 있는 유형 → 단계 풀이 템플릿
   *   없는 유형 → 한 줄 풀이
   */
  sameFracMixed: {
    grid: 'wide', count: 8,
    render: (problem) => {
      const data = { ...problem, reduce: true }; // 5학년: 답을 약분
      const { type } = data;
      if (type === 'addGe1') return T.sameFracAddGe1Step.render(data);
      if (type === 'mixedAddCarry') return T.sameMixedAddCarryStep.render(data);
      if (type === 'oneMinusFrac') return T.oneMinusFracStep.render(data);
      if (type === 'intMinusFrac') return T.intMinusFracStep.render(data);
      if (type === 'mixedSubBorrow') return T.sameMixedSubBorrowStep.render(data);
      return htmlProblem('frac-row', inlineSameFracOneLine(data));
    },
  },

  /** sameFracMixed 의 단순 계산판: 모든 유형을 '식 = □' 한 줄로 (2026-12-21) */
  sameFracMixedSimple: {
    grid: 'practice', count: 15,
    render: (problem) => {
      const data = { ...problem, reduce: true }; // 5학년: 답을 약분
      const { type } = data;
      if (type === 'addGe1') return T.sameFracAddGe1Step.compact(data);
      if (type === 'mixedAddCarry') return T.sameMixedAddCarryStep.compact(data);
      if (type === 'oneMinusFrac') return T.oneMinusFracStep.compact(data);
      if (type === 'intMinusFrac') return T.intMinusFracStep.compact(data);
      if (type === 'mixedSubBorrow') return T.sameMixedSubBorrowStep.compact(data);
      return htmlProblem('frac-row', inlineSameFracOneLine(data));
    },
  },

  /** 1 − (진분수) — 1 = d/d 변환 단계 */
  oneMinusFracStep: {
    grid: 'wide', count: 6,
    compact: ({ n, d, reduce }) => sameDenLine('1', '\u2212', fracD(n, d), sameDenAnswerHtml(d - n, d, reduce)),
    render: ({ n, d, reduce }) => fracStepProblem(inline1MinusFrac(n, d, reduce)),
  },

  /** (자연수) − (진분수) — 자연수 받아내림 단계 */
  intMinusFracStep: {
    grid: 'wide', count: 6,
    compact: ({ w, n, d, reduce }) => sameDenLine(String(w), '\u2212', fracD(n, d), sameDenAnswerHtml(w * d - n, d, reduce)),
    render: ({ w, n, d, reduce }) => fracStepProblem(inlineIntMinusFrac(w, n, d, reduce)),
  },

  /** (자연수) − (대분수) — 자연수 받아내림 단계 */
  intMinusMixedStep: {
    grid: 'wide', count: 6,
    compact: ({ w, wm, n, d }) => sameDenLine(String(w), '\u2212', mixedD(wm, n, d), sameDenResultHtml(w * d - (wm * d + n), d)),
    render: ({ w, wm, n, d }) => fracStepProblem(inlineIntMinusMixed(w, wm, n, d)),
  },

  /** 분모 같은 (대분수)+(대분수), 받아올림 — 자연수·분수 따로 */
  sameMixedAddCarryStep: {
    grid: 'wide', count: 6,
    compact: ({ w1, n1, w2, n2, d, reduce }) => sameDenLine(mixedD(w1, n1, d), '+', mixedD(w2, n2, d), sameDenAnswerHtml((w1 + w2) * d + n1 + n2, d, reduce)),
    render: ({ w1, n1, w2, n2, d, reduce }) => fracStepProblemMultiLine(inlineSameMixedAddCarry(w1, n1, w2, n2, d, reduce)),
  },

  /** 분모 같은 (대분수)−(대분수), 받아내임 — 자연수·분수 따로 */
  sameMixedSubBorrowStep: {
    grid: 'wide', count: 6,
    compact: ({ w1, n1, w2, n2, d, reduce }) => sameDenLine(mixedD(w1, n1, d), '\u2212', mixedD(w2, n2, d), sameDenAnswerHtml((w1 - w2) * d + n1 - n2, d, reduce)),
    render: ({ w1, n1, w2, n2, d, reduce }) => fracStepProblemMultiLine(inlineSameMixedSubBorrow(w1, n1, w2, n2, d, reduce)),
  },

  /** 분수의 곱셈 — 계산 과정 */
  fracMulStep: {
    grid: 'wide', count: 8,
    render: ({ left, right }) => fracStepProblemMultiLine(inlineFracMulStep(left, right), 'frac-mul-step'),
  },

  /** (대분수)×(자연수), (자연수)×(대분수) — 자연수·분수 따로 곱하기 */
  mixedMulSeparateStep: {
    grid: 'wide', count: 6,
    render: ({ left, right }) => fracStepProblemRows(inlineMixedMulSeparate(left, right), 'mixed-separate-step'),
  },

  /** (진분수)×(진분수), (단위분수)×(단위분수) — 넓이 모델 그림으로 원리 알아보기 */
  fracAreaModel: {
    grid: 'wide', count: 6,
    render: ({ left, right }) => {
      const { svg, lines } = inlineFracAreaModel(left, right);
      return areaModelProblem(svg, lines, 'frac-area-model');
    },
  },

  /** (대분수)×(대분수) — 넓이 모델 그림으로 원리 알아보기 */
  mixedAreaModel: {
    grid: 'wide', count: 4,
    render: ({ left, right }) => {
      const { svg, lines } = inlineMixedAreaModel(left, right);
      return areaModelProblem(svg, lines, 'frac-area-model frac-area-model-mixed');
    },
  },

  /** 분수의 나눗셈 — 계산 과정 */
  fracDivStep: {
    grid: 'wide', count: 4,
    render: ({ left, right }) => fracStepProblemMultiLine(inlineFracDivStep(left, right), 'frac-mul-step frac-div-step'),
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

  /* ── (두 자리 수) × (두 자리 수) 곱셈의 원리 ── */

  /** ① (두 자리 수) × (몇십) — 0을 한 개 붙이는 까닭 */
  mul2d2dTens: {
    grid: 'concept', count: 10,
    render: (data) => mulPrincipleProblem(data, 'concept-layout', mulPrincipleRows(inlineMulTens(data)), 'mul-principle'),
  },

  /** ② 넓이 그림으로 알아보기 — 곱하는 수를 몇십과 몇으로 가른 직사각형 */
  mul2d2dArea: {
    grid: 'wide', count: 6,
    render: (data) => {
      const { svg, lines } = inlineMulArea(data);
      return mulPrincipleProblem(data, 'shape-layout', `<div class="shape-card">${svg}${mulPrincipleRows(lines)}</div>`, 'mul-principle mul-principle-area');
    },
  },

  /** ③ 자릿값으로 갈라서 계산하기 */
  mul2d2dSplit: {
    grid: 'wide', count: 6,
    render: (data) => mulPrincipleProblem(data, 'concept-layout', mulPrincipleRows(inlineMulSplit(data)), 'mul-principle'),
  },

  /** ④ 세로셈 — 부분곱 두 줄을 따로 쓰고 더하기 */
  mul2d2dVertical: {
    grid: 'wide', count: 6,
    render: (data) => mulPrincipleProblem(data, 'concept-layout', mulVerticalPartialHtml(data), 'mul-principle mul-principle-vertical'),
  },

  /** ⑤ 틀린 풀이 고치기 (0을 하나 더 붙임 / 십의 자리를 일의 자리처럼 곱함) */
  mul2d2dErrorFix: {
    grid: 'single', count: 4,
    render: (data) => mulPrincipleProblem(data, 'concept-layout', mulErrorFixHtml(data), 'mul-principle mul-principle-error'),
  },

  /** ⑥ 문장으로 설명하기 (빈칸 문장틀) */
  mul2d2dSentence: {
    grid: 'single', count: 3,
    render: (data) => mulPrincipleProblem(data, 'concept-layout', mulPrincipleRows(inlineMulSentence(data), 'mul-sentence'), 'mul-principle mul-principle-sentence'),
  },

  /* ── 분수의 곱셈 집중 연습 ── */

  /** 보기 따라 풀기: 풀이 전체 보기 → 빈칸 채우기 → 혼자 풀기 (한 장 안에서 차례로) */
  fracFocusGuided: {
    grid: 'wide', count: 8,
    render: (data) => fracFocusProblem(data, fracFocusGuidedHtml(data), `frac-focus-${data.phase}`),
  },

  /** 틀린 풀이 고치기: 틀린 풀이 + 바르게 풀기 + 까닭을 문장으로 쓰기 */
  fracFocusErrorFix: {
    grid: 'single', count: 4,
    render: (data) => fracFocusProblem(data, fracFocusErrorFixHtml(data), 'frac-focus-error'),
  },

  /** 나눗셈법 (최대공약수/최소공배수 구하기) */
  divMethod: {
    grid: 'concept', count: 6,
    render: ({ a, b, mode }) => {
      const html = buildDivMethodHtml(a, b, mode);
      return htmlProblem('concept-layout', `<div class="concept-card">${html}</div>`);
    },
  },

  /** PDF 격자 세로셈 (자릿수 칸 형태) */
  pdfGrid: {
    grid: 'standard', count: 20,
    render: (data) => data, // PDF 렌더러가 직접 처리
  },

  /** 자유 HTML (기존 제너레이터 호환) */
  raw: {
    grid: 'standard', count: 20,
    render: (data) => data, // 제너레이터가 직접 문제 객체 반환
  },
};

/* ================================================================
   템플릿 + 제너레이터 조합 유틸
   ================================================================ */

/**
 * 템플릿과 제너레이터를 결합하여 최종 제너레이터 함수를 만든다.
 * 카탈로그 빌더에서 내부적으로 사용.
 */
/**
 * 단계 풀이 템플릿 → 단순 계산(식 = □ 한 줄) 템플릿 (2026-12-21)
 * 같은 문항 생성기로 '계산 과정' 학습지와 짝이 되는 '단순 계산' 학습지를 만든다.
 * 단계 풀이 템플릿에 compact(data) 가 있어야 한다.
 *
 *   학습지('받아올림 대분수 덧셈', simpleCalc(T.mixedImproperStep), genMixedAddCarry, { ... })
 */
export function simpleCalc(stepTemplate) {
  if (!stepTemplate || typeof stepTemplate.compact !== 'function') {
    throw new Error('simpleCalc: compact(data) 가 있는 단계 풀이 템플릿이 필요함');
  }
  return {
    grid: 'practice', count: 15,
    compact: stepTemplate.compact,
    render: stepTemplate.compact,
  };
}

export function bindTemplate(template, generator) {
  if (!template) return generator; // 템플릿 없으면 제너레이터 직접 사용
  // problemIndex(문항 번호)도 넘겨 제너레이터가 번호에 따라 유형을 번갈아 낼 수 있게 함
  const bound = (ctx = {}, problemIndex) => template.render(generator(ctx, problemIndex));
  bound._template = template;
  bound._generator = generator;
  return bound;
}
