'use strict';

/**
 * 분수의 곱셈 집중 연습 템플릿 (5-2 2단원: 보기 따라 풀기 · 틀린 풀이 고치기)
 */

import { gcd, simplify, josa } from '../utils.js';
import { fracD, mixedD, numBlank, mixedBlank } from '../helpers.js';
import { htmlProblem } from './primitives.js';
import { fracMulOperandHtml, fracMulImproper } from './fraction.js';

const MUL = '<span class="op-txt">×</span>';
const EQ = '<span class="eq-txt">=</span>';
const PLUS = '<span class="op-txt">+</span>';
const FRAC_FOCUS_PHASES = { example: '보기', blank: '빈칸 채우기', solo: '혼자 풀기' };

function fracFocusProblem({ left, right }, html, itemClass) {
  const key = (term) => { const f = fracMulImproper(term); return `${f.n}/${f.d}`; };
  const pair = [key(left), key(right)].sort().join('x');
  return { ...htmlProblem('concept-layout', html, `frac-focus ${itemClass}`), uniqueKeys: [`fracfocus:${pair}`] };
}

function fracFocusAnswer(num, den) {
  const [n, d] = simplify(num, den);
  const whole = Math.floor(n / d);
  const remain = n % d;
  const text = [whole || '', remain ? `${remain}/${d}` : ''].filter(Boolean).join(' ');
  let html = String(whole);
  if (remain) html = whole ? mixedD(whole, remain, d) : fracD(remain, d);
  return `<div class="frac-focus-answer">답 <span class="frac-focus-answer-box" data-ans="${text}"><span>${html}</span></span></div>`;
}

function fracFocusCut(value, reduced, blank) {
  const show = blank ? numBlank : (v) => v;
  if (value === reduced) return show(value);
  const small = blank ? numBlank(reduced) : reduced;
  return `<span class="frac-cut"><span class="frac-cut-old">${show(value)}</span><span class="frac-cut-new">${small}</span></span>`;
}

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

export const fractionFocusTemplates = {
  fracFocusGuided: {
    grid: 'wide', count: 8,
    render: (data) => fracFocusProblem(data, fracFocusGuidedHtml(data), `frac-focus-${data.phase}`),
  },
  fracFocusErrorFix: {
    grid: 'single', count: 4,
    render: (data) => fracFocusProblem(data, fracFocusErrorFixHtml(data), 'frac-focus-error'),
  },
};
