'use strict';

/**
 * 분수 비교 · 변환 · 통분 · 동분모 단계 · 분수의 곱셈/나눗셈/넓이 모델 템플릿
 */

import { lcm, simplify } from '../utils.js';
import {
  fracD, mixedD, numBlank, symBlank,
  fracBlank, mixedBlank, formulaResultHtml, sameDenResultHtml,
} from '../helpers.js';
import { fracAreaModelSvg, mixedAreaModelSvg } from '../svg-shapes.js';
import {
  htmlProblem, compactFracProblem, sameDenAnswerHtml, sameDenLine,
  fracStepProblem, fracStepProblemMultiLine, fracStepProblemRows, areaModelProblem,
} from './primitives.js';

function fracExpand(n, d, m) {
  return fracD(`${n} \u00d7 ${numBlank(m)}`, `${d} \u00d7 ${numBlank(m)}`);
}

function fracWithBlankDen(n, d) {
  return fracD(numBlank(n), numBlank(d));
}

export function fracMulOperandHtml(term) {
  if (term.kind === 'int') return term.value;
  if (term.kind === 'mixed') return mixedD(term.w, term.n, term.d);
  return fracD(term.n, term.d);
}

export function fracMulImproper(term) {
  if (term.kind === 'int') return { n: term.value, d: 1 };
  if (term.kind === 'mixed') return { n: (term.w * term.d) + term.n, d: term.d };
  return { n: term.n, d: term.d };
}

function fracMulConvertedHtml(term, improper) {
  if (term.kind === 'mixed') return fracBlank(improper.n, improper.d);
  return fracMulOperandHtml(term);
}

function fracMulProductHtml(left, right) {
  if (left.d === 1) return fracD(`${numBlank(left.n)} \u00d7 ${numBlank(right.n)}`, right.d);
  if (right.d === 1) return fracD(`${numBlank(left.n)} \u00d7 ${numBlank(right.n)}`, left.d);
  return fracD(`${numBlank(left.n)} \u00d7 ${numBlank(right.n)}`, `${numBlank(left.d)} \u00d7 ${numBlank(right.d)}`);
}

function fracDivReciprocal(term) {
  if (term.kind === 'int') return { n: 1, d: term.value };
  if (term.kind === 'mixed') return { n: term.d, d: (term.w * term.d) + term.n };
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
    line5 = `${eq} ${numBlank(wholeProd)} + ${numBlank(sn)} ${eq} ${numBlank(wholeProd + sn)}`;
  } else if (sn > sd) {
    const extra = Math.floor(sn / sd);
    const remain = sn % sd;
    line5 = `${eq} ${numBlank(wholeProd)} + ${mixedBlank(extra, remain, sd)} ${eq} ${mixedBlank(wholeProd + extra, remain, sd)}`;
  } else {
    line4 += ` ${eq} ${mixedBlank(wholeProd, sn, sd)}`;
  }
  return { line1, line2, line3, line4, line5 };
}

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

function inlineMixedAreaModel(leftTerm, rightTerm) {
  const { w: w1, n: n1, d: d1 } = leftTerm;
  const { w: w2, n: n2, d: d2 } = rightTerm;
  const svg = mixedAreaModelSvg(w1, n1, d1, w2, n2, d2);
  const i1 = (w1 * d1) + n1;
  const i2 = (w2 * d2) + n2;
  const den = d1 * d2;
  const eq = '<span class="eq-txt">=</span>';
  const times = '<span class="op-txt">×</span>';
  const line1 = `${mixedD(w1, n1, d1)} ${times} ${mixedD(w2, n2, d2)} ${eq} ${fracD(i1, d1)} ${times} ${fracD(i2, d2)}`;
  const line2 = `${eq} ${fracD(`${numBlank(i1)} × ${numBlank(i2)}`, `${d1} × ${d2}`)}`
    + ` ${eq} ${fracD(`<span class="blank-wide">${numBlank(i1 * i2)}</span>`, den)}`;
  const line3 = `${eq} ${formulaResultHtml(i1 * i2, den)}`;
  return { svg, lines: [line1, line2, line3] };
}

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
      line5 = wholeDiff === 0 ? `<span class="eq-txt">=</span> ${fracBlank(sn, sd)}` : `<span class="eq-txt">=</span> ${mixedBlank(wholeDiff, sn, sd)}`;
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
      line5 += wholeDiff === 0 ? ` <span class="eq-txt">=</span> ${fracBlank(sn, sd)}` : ` <span class="eq-txt">=</span> ${mixedBlank(wholeDiff, sn, sd)}`;
    }
  }
  return { line1, line2, line3, line4, line5 };
}

/* ── 분모 같은 분수 단계 풀이 (4-2 및 5-2 총연습) ── */

function inlineSameFracAddGe1(a, b, d, reduce = false) {
  const sum = a + b;
  let s = `${fracD(a, d)} <span class="op-txt">+</span> ${fracD(b, d)}`;
  s += ` <span class="eq-txt">=</span> ${fracD(numBlank(sum), d)}`;
  s += ` <span class="eq-txt">=</span> ${sameDenAnswerHtml(sum, d, reduce)}`;
  return s;
}

function inline1MinusFrac(n, d, reduce = false) {
  let s = `1 <span class="op-txt">−</span> ${fracD(n, d)}`;
  s += ` <span class="eq-txt">=</span> ${fracBlank(d, d)} <span class="op-txt">−</span> ${fracD(n, d)}`;
  s += ` <span class="eq-txt">=</span> ${sameDenAnswerHtml(d - n, d, reduce)}`;
  return s;
}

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

function inlineIntMinusMixed(w, wm, n, d) {
  const wholeDiff = w - wm - 1;
  let s = `${w} <span class="op-txt">−</span> ${mixedD(wm, n, d)}`;
  s += ` <span class="eq-txt">=</span> ${mixedBlank(w - 1, d, d)} <span class="op-txt">−</span> ${mixedD(wm, n, d)}`;
  s += wholeDiff === 0
    ? ` <span class="eq-txt">=</span> ${fracBlank(d - n, d)}`
    : ` <span class="eq-txt">=</span> ${mixedBlank(wholeDiff, d - n, d)}`;
  return s;
}

function inlineSameMixedAddCarry(w1, n1, w2, n2, d, reduce = false) {
  const fracSum = n1 + n2;
  const wholeSum = w1 + w2;
  const line1 = `${mixedD(w1, n1, d)} <span class="op-txt">+</span> ${mixedD(w2, n2, d)}`;
  const line2 = `<span class="eq-txt">=</span> (${numBlank(w1)} + ${numBlank(w2)}) + (${fracD(n1, d)} <span class="op-txt">+</span> ${fracD(n2, d)})`;
  let line3 = `<span class="eq-txt">=</span> ${numBlank(wholeSum)} + ${fracD(numBlank(fracSum), d)}`;
  line3 += ` <span class="eq-txt">=</span> ${sameDenAnswerHtml(wholeSum * d + fracSum, d, reduce)}`;
  return { line1, line2, line3 };
}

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

const sameDenStepTemplates = {
  sameFracAddGe1Step: {
    grid: 'wide', count: 6,
    compact: ({ a, b, d, reduce }) => sameDenLine(fracD(a, d), '+', fracD(b, d), sameDenAnswerHtml(a + b, d, reduce)),
    render: ({ a, b, d, reduce }) => fracStepProblem(inlineSameFracAddGe1(a, b, d, reduce)),
  },
  oneMinusFracStep: {
    grid: 'wide', count: 6,
    compact: ({ n, d, reduce }) => sameDenLine('1', '\u2212', fracD(n, d), sameDenAnswerHtml(d - n, d, reduce)),
    render: ({ n, d, reduce }) => fracStepProblem(inline1MinusFrac(n, d, reduce)),
  },
  intMinusFracStep: {
    grid: 'wide', count: 6,
    compact: ({ w, n, d, reduce }) => sameDenLine(String(w), '\u2212', fracD(n, d), sameDenAnswerHtml(w * d - n, d, reduce)),
    render: ({ w, n, d, reduce }) => fracStepProblem(inlineIntMinusFrac(w, n, d, reduce)),
  },
  intMinusMixedStep: {
    grid: 'wide', count: 6,
    compact: ({ w, wm, n, d }) => sameDenLine(String(w), '\u2212', mixedD(wm, n, d), sameDenResultHtml(w * d - (wm * d + n), d)),
    render: ({ w, wm, n, d }) => fracStepProblem(inlineIntMinusMixed(w, wm, n, d)),
  },
  sameMixedAddCarryStep: {
    grid: 'wide', count: 6,
    compact: ({ w1, n1, w2, n2, d, reduce }) => sameDenLine(mixedD(w1, n1, d), '+', mixedD(w2, n2, d), sameDenAnswerHtml((w1 + w2) * d + n1 + n2, d, reduce)),
    render: ({ w1, n1, w2, n2, d, reduce }) => fracStepProblemMultiLine(inlineSameMixedAddCarry(w1, n1, w2, n2, d, reduce)),
  },
  sameMixedSubBorrowStep: {
    grid: 'wide', count: 6,
    compact: ({ w1, n1, w2, n2, d, reduce }) => sameDenLine(mixedD(w1, n1, d), '\u2212', mixedD(w2, n2, d), sameDenAnswerHtml((w1 - w2) * d + n1 - n2, d, reduce)),
    render: ({ w1, n1, w2, n2, d, reduce }) => fracStepProblemMultiLine(inlineSameMixedSubBorrow(w1, n1, w2, n2, d, reduce)),
  },
};

export const fractionTemplates = {
  fracCompare: {
    grid: 'practice', count: 15,
    render: ({ left, right, leftVal, rightVal }) =>
      htmlProblem('frac-row', `${left} ${symBlank(leftVal > rightVal ? '>' : '<')} ${right}`),
  },
  equivFracChoice: {
    grid: 'practice', count: 15,
    render: ({ n, d, answer, choices }) => htmlProblem('equiv-choice', `
      <div class="equiv-choice-main">${fracD(n, d)} <span class="eq-txt">=</span> ${fracBlank(answer.n, answer.d)}</div>
      <div class="equiv-choice-box">${choices.map((choice) => fracD(choice.n, choice.d)).join('')}</div>
    `),
  },
  fracConvert: {
    grid: 'practice', count: 15,
    render: (data) => htmlProblem('frac-row', data.html),
  },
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
  ...sameDenStepTemplates,
  sameFracMixed: {
    grid: 'wide', count: 8,
    render: (problem) => {
      const data = { ...problem, reduce: true };
      const { type } = data;
      if (type === 'addGe1') return sameDenStepTemplates.sameFracAddGe1Step.render(data);
      if (type === 'mixedAddCarry') return sameDenStepTemplates.sameMixedAddCarryStep.render(data);
      if (type === 'oneMinusFrac') return sameDenStepTemplates.oneMinusFracStep.render(data);
      if (type === 'intMinusFrac') return sameDenStepTemplates.intMinusFracStep.render(data);
      if (type === 'mixedSubBorrow') return sameDenStepTemplates.sameMixedSubBorrowStep.render(data);
      return htmlProblem('frac-row', inlineSameFracOneLine(data));
    },
  },
  sameFracMixedSimple: {
    grid: 'practice', count: 15,
    render: (problem) => {
      const data = { ...problem, reduce: true };
      const { type } = data;
      if (type === 'addGe1') return sameDenStepTemplates.sameFracAddGe1Step.compact(data);
      if (type === 'mixedAddCarry') return sameDenStepTemplates.sameMixedAddCarryStep.compact(data);
      if (type === 'oneMinusFrac') return sameDenStepTemplates.oneMinusFracStep.compact(data);
      if (type === 'intMinusFrac') return sameDenStepTemplates.intMinusFracStep.compact(data);
      if (type === 'mixedSubBorrow') return sameDenStepTemplates.sameMixedSubBorrowStep.compact(data);
      return htmlProblem('frac-row', inlineSameFracOneLine(data));
    },
  },
  fracMulStep: {
    grid: 'wide', count: 8,
    render: ({ left, right }) => fracStepProblemMultiLine(inlineFracMulStep(left, right), 'frac-mul-step'),
  },
  mixedMulSeparateStep: {
    grid: 'wide', count: 6,
    render: ({ left, right }) => fracStepProblemRows(inlineMixedMulSeparate(left, right), 'mixed-separate-step'),
  },
  fracAreaModel: {
    grid: 'wide', count: 6,
    render: ({ left, right }) => {
      const { svg, lines } = inlineFracAreaModel(left, right);
      return areaModelProblem(svg, lines, 'frac-area-model');
    },
  },
  mixedAreaModel: {
    grid: 'wide', count: 4,
    render: ({ left, right }) => {
      const { svg, lines } = inlineMixedAreaModel(left, right);
      return areaModelProblem(svg, lines, 'frac-area-model frac-area-model-mixed');
    },
  },
  fracDivStep: {
    grid: 'wide', count: 4,
    render: ({ left, right }) => fracStepProblemMultiLine(inlineFracDivStep(left, right), 'frac-mul-step frac-div-step'),
  },
};
