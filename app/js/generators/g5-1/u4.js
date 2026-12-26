'use strict';

import { rand, randChoice, shuffled, gcd, lcm, lcdFracLimitsForStage, relatedDenominatorPair } from '../../utils.js';
import { fracD, mixedD, numBlank, symBlank, fracBlank, mixedBlank } from '../../helpers.js';
import { htmlProblem } from '../../templates.js';

export function genU4PreCmp() {
  const den = rand(5, 12);
  let a, b;
  do { a = rand(1, den - 1); b = rand(1, den - 1); } while (a === b);
  return htmlProblem('frac-row', `${fracD(a, den)} ${symBlank(a > b ? '>' : '<')} ${fracD(b, den)}`);
}

export function genU4PreConv() {
  const den = rand(2, 7), whole = rand(1, 3), rem = rand(1, den - 1);
  return htmlProblem('frac-row', `${fracD((whole * den) + rem, den)} <span class="eq-txt">=</span> ${mixedBlank(whole, rem, den)}`);
}

export function genU4PreImproperToMixedProcess() {
  const den = rand(2, 7), whole = rand(1, 3), rem = rand(1, den - 1);
  const improper = (whole * den) + rem;
  return htmlProblem('concept-layout', `<div class="concept-card"><div class="concept-answer">${fracD(improper, den)} <span class="eq-txt">=</span> ${mixedBlank(whole, rem, den)}</div><div class="lcd-process-row">${numBlank(improper)} \u00f7 ${numBlank(den)} <span class="eq-txt">=</span> ${numBlank(whole)} \u2026 ${numBlank(rem)}</div></div>`);
}

/**
 * 크기가 같은 분수 찾기 — 보기 4개 중 크기가 같은 것은 꼭 1개 (답이 하나로 정해짐).
 * 틀린 보기는 학생이 자주 하는 실수에서 만든다:
 *   분자·분모에 같은 수를 더함 / 분모에만 곱함 / 분자나 분모를 1 다르게 곱함
 */
export function genU4MainEquivFind() {
  let n, d;
  do { d = rand(2, 8); n = rand(1, d - 1); } while (gcd(n, d) !== 1);
  const m = rand(2, 4);
  const answer = { n: n * m, d: d * m };

  const choices = [answer];
  const addWrong = (wrong) => {
    const proper = wrong.n >= 1 && wrong.n < wrong.d;
    const sameSize = wrong.n * d === wrong.d * n;
    const used = choices.some((choice) => choice.n === wrong.n && choice.d === wrong.d);
    if (proper && !sameSize && !used && choices.length < 4) choices.push(wrong);
  };
  addWrong({ n: n + m, d: d + m });
  shuffled([
    { n, d: d * m },
    { n: n * m + 1, d: d * m },
    { n: n * m - 1, d: d * m },
    { n: n * m, d: d * m + 1 },
    { n: n * m, d: d * m - 1 },
  ]).forEach(addWrong);

  return { n, d, answer, choices: shuffled(choices) };
}

export function genU4MainEquivMake() {
  const den = rand(2, 7), num = rand(1, den - 1), m = rand(2, 5);
  if (rand(1, 2) === 1) {
    return htmlProblem('frac-row', `${fracD(num, den)} <span class="eq-txt">=</span> <span class="frac-blank"><span class="fb-top" data-ans="${num * m}">${num * m}</span><span class="fb-line"></span><span class="fb-bot">${den * m}</span></span>`);
  }
  return htmlProblem('frac-row', `${fracD(num, den)} <span class="eq-txt">=</span> <span class="frac-blank"><span class="fb-top">${num * m}</span><span class="fb-line"></span><span class="fb-bot" data-ans="${den * m}">${den * m}</span></span>`);
}

// \uc57d\ubd84 \u2014 \ub2e8\uacc4\uc5d0 \ub530\ub77c \uacb0\uacfc \ubd84\ubaa8 d \uc758 \uc0c1\ud55c\uc774 \ucee4\uc9d0. g (\uacf5\uc57d\uc218) \ub294 d \uc640 \ube44\ub840\ud574 \uc120\ud0dd.
function pickReduceParams(ctx) {
  const { dMax } = lcdFracLimitsForStage(ctx.fractionStage || 2);
  let n, d, g, tries = 0;
  do {
    const dCap = Math.max(3, Math.min(9, Math.floor(dMax / 2)));
    n = rand(1, dCap - 1);
    d = rand(n + 1, dCap);
    const gMaxByDmax = Math.max(2, Math.floor(dMax / d));
    g = rand(2, Math.max(2, Math.min(6, gMaxByDmax)));
    tries++;
  } while (gcd(n, d) > 1 && tries < 50);
  return { n, d, g };
}

export function genU4MainRedProcess(ctx = {}) {
  const { n, d, g } = pickReduceParams(ctx);
  const num = n * g, den = d * g;
  return htmlProblem('concept-layout', `<div class="concept-card"><div class="concept-answer">${fracD(num, den)} <span class="eq-txt">=</span> ${fracD(`${num} \u00f7 ${numBlank(g)}`, `${den} \u00f7 ${numBlank(g)}`)} <span class="eq-txt">=</span> ${fracBlank(n, d)}</div></div>`);
}

export function genU4MainRed(ctx = {}) {
  const { n, d, g } = pickReduceParams(ctx);
  return htmlProblem('frac-row', `${fracD(n * g, d * g)} <span class="eq-txt">=</span> ${fracBlank(n, d)}`);
}

function pickLcdPair(ctx) {
  const { dMin, dMax } = lcdFracLimitsForStage(ctx.fractionStage || 2);
  return relatedDenominatorPair(dMin, dMax);
}

export function genU4MainLcdProcess(ctx = {}) {
  const { d1, d2 } = pickLcdPair(ctx);
  const n1 = rand(1, d1 - 1), n2 = rand(1, d2 - 1), common = lcm(d1, d2);
  const m1 = common / d1, m2 = common / d2;
  return htmlProblem('concept-layout', `<div class="concept-card"><div class="concept-answer">${fracD(n1, d1)} <span class="eq-txt">=</span> ${fracD(`${n1} \u00d7 ${numBlank(m1)}`, `${d1} \u00d7 ${numBlank(m1)}`)} <span class="eq-txt">=</span> ${fracBlank(n1 * m1, common)}</div><div class="concept-answer">${fracD(n2, d2)} <span class="eq-txt">=</span> ${fracD(`${n2} \u00d7 ${numBlank(m2)}`, `${d2} \u00d7 ${numBlank(m2)}`)} <span class="eq-txt">=</span> ${fracBlank(n2 * m2, common)}</div></div>`);
}

export function genU4MainLcd(ctx = {}) {
  const { d1, d2 } = pickLcdPair(ctx);
  const n1 = rand(1, d1 - 1), n2 = rand(1, d2 - 1), common = lcm(d1, d2);
  return htmlProblem('frac-row', `${fracD(n1, d1)} <span class="eq-txt">=</span> ${fracBlank(n1 * (common / d1), common)} <span class="op-txt">,</span> ${fracD(n2, d2)} <span class="eq-txt">=</span> ${fracBlank(n2 * (common / d2), common)}`);
}

export function genU4MainCmp(ctx = {}) {
  const { d1, d2 } = pickLcdPair(ctx);
  let n1, n2, tries2 = 0;
  do {
    n1 = rand(1, d1 - 1); n2 = rand(1, d2 - 1);
    tries2++;
  } while (n1 / d1 === n2 / d2 && tries2 < 30);
  const common = lcm(d1, d2);
  const m1 = common / d1, m2 = common / d2, cn1 = n1 * m1, cn2 = n2 * m2;
  return htmlProblem('concept-layout', `<div class="concept-card"><div class="concept-answer">${fracD(n1, d1)} ${symBlank(n1 / d1 > n2 / d2 ? '>' : '<')} ${fracD(n2, d2)}</div><div class="lcd-process-row"><span class="lcd-label">통분</span>${fracD(n1, d1)} <span class="eq-txt">=</span> ${fracBlank(cn1, common)}<span class="op-txt">,</span>${fracD(n2, d2)} <span class="eq-txt">=</span> ${fracBlank(cn2, common)}</div></div>`);
}

// 연산 집중(진단지 포함): 통분 과정 없이 크기 비교 한 줄만 (분모 다른 두 진분수)
export function genU4MainCmpCompact(ctx = {}) {
  const { d1, d2 } = pickLcdPair(ctx);
  let n1, n2, tries = 0;
  do {
    n1 = rand(1, d1 - 1); n2 = rand(1, d2 - 1);
    tries++;
  } while (n1 / d1 === n2 / d2 && tries < 30);
  return htmlProblem('frac-row', `${fracD(n1, d1)} ${symBlank(n1 / d1 > n2 / d2 ? '>' : '<')} ${fracD(n2, d2)}`);
}

function decToFrac(dec) {
  const str = String(dec), dotIdx = str.indexOf('.');
  if (dotIdx === -1) return { n: Number(dec), d: 1 };
  const decimals = str.length - dotIdx - 1, d = Math.pow(10, decimals);
  const n = Math.round(dec * d), g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export function genU4MainDecCmp() {
  const set = randChoice([
    { n: 1, d: 2, dec: '0.6' }, { n: 3, d: 4, dec: '0.7' }, { n: 2, d: 5, dec: '0.5' },
    { n: 7, d: 10, dec: '0.6' }, { n: 1, d: 4, dec: '0.3' }, { n: 3, d: 5, dec: '0.8' },
    { n: 1, d: 5, dec: '0.3' }, { n: 3, d: 10, dec: '0.4' }, { n: 4, d: 5, dec: '0.7' },
    { n: 9, d: 10, dec: '0.8' },
  ]);
  const answer = (set.n / set.d) > parseFloat(set.dec) ? '>' : '<';
  const decFrac = decToFrac(parseFloat(set.dec));
  const common = lcm(set.d, decFrac.d), m1 = common / set.d, m2 = common / decFrac.d;
  const cn1 = set.n * m1, cn2 = decFrac.n * m2;
  let processHtml = `<div class="lcd-process-row"><span class="lcd-label">소수\u2192분수</span> ${set.dec} <span class="eq-txt">=</span> ${fracBlank(decFrac.n, decFrac.d)}</div>`;
  if ((set.d !== common || decFrac.d !== common) && decFrac.d !== set.d) {
    processHtml += `<div class="lcd-process-row"><span class="lcd-label">통분</span> ${fracD(set.n, set.d)} <span class="eq-txt">=</span> ${fracBlank(cn1, common)} <span class="op-txt">,</span> ${fracD(decFrac.n, decFrac.d)} <span class="eq-txt">=</span> ${fracBlank(cn2, common)}</div>`;
  }
  return htmlProblem('concept-layout', `<div class="concept-card"><div class="concept-answer">${fracD(set.n, set.d)} ${symBlank(answer)} <span style="color:#2f3640;">${set.dec}</span></div>${processHtml}</div>`);
}

/**
 * 연산 집중: 분수와 소수 크기 비교 한 줄 (바꾸는 과정 없이)
 * 분모가 10·100 의 약수인 진분수와 소수 한 자리·두 자리 수. 어림으로 바로 답이 나오지 않게
 * 두 수의 차를 0.2 이하로 둔다. 모두 100배 한 자연수로 비교해 부동소수점 오차가 없다.
 */
export function genU4MainDecCmpSimple() {
  const d = randChoice([2, 4, 5, 10, 20, 25]);
  let n;
  do { n = rand(1, d - 1); } while (gcd(n, d) !== 1);
  const frac100 = (n * 100) / d;
  const step = rand(1, 2) === 1 ? 10 : 1; // 소수 한 자리 / 두 자리
  let dec100;
  do {
    dec100 = rand(1, 100 / step - 1) * step;
  } while (dec100 === frac100 || Math.abs(dec100 - frac100) > 20);
  return htmlProblem('frac-row', `${fracD(n, d)} ${symBlank(frac100 > dec100 ? '>' : '<')} <span class="eq-txt">${dec100 / 100}</span>`);
}
