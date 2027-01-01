'use strict';

/**
 * 3학년 2학기 4단원 — 분수
 * 분모 같은 분수 비교, 가분수 ↔ 대분수 변환 (원본 소유권)
 */

import { rand, properFracLimitsForStage } from '../../utils.js';
import { fracD, mixedD, numBlank, symBlank, fracBlank, mixedBlank } from '../../helpers.js';
import { htmlProblem } from '../../templates.js';

function pickDenominator(ctx = {}, minFloor = 2) {
  const { dMin, dMax } = properFracLimitsForStage(ctx.fractionStage || 2);
  return rand(Math.max(minFloor, dMin), dMax);
}

export function genG32U5FracSameDenCmp() {
  const den = rand(5, 12);
  let a, b;
  do { a = rand(1, den - 1); b = rand(1, den - 1); } while (a === b);
  return htmlProblem('frac-row', `${fracD(a, den)} ${symBlank(a > b ? '>' : '<')} ${fracD(b, den)}`);
}

export function genG32U5ImproperToMixed() {
  const den = rand(2, 7), whole = rand(1, 3), rem = rand(1, den - 1);
  return htmlProblem('frac-row', `${fracD((whole * den) + rem, den)} <span class="eq-txt">=</span> ${mixedBlank(whole, rem, den)}`);
}

export function genG32U5ImproperToMixedProcess() {
  const den = rand(2, 7), whole = rand(1, 3), rem = rand(1, den - 1);
  const improper = (whole * den) + rem;
  return htmlProblem(
    'concept-layout',
    `<div class="concept-card"><div class="concept-answer">${fracD(improper, den)} <span class="eq-txt">=</span> ${mixedBlank(whole, rem, den)}</div><div class="lcd-process-row">${numBlank(improper)} \u00f7 ${numBlank(den)} <span class="eq-txt">=</span> ${numBlank(whole)} \u2026 ${numBlank(rem)}</div></div>`,
  );
}

export function genG32U5MixedToImproperProcess(ctx = {}) {
  const d = pickDenominator(ctx, 2), w = rand(1, 4), n = rand(1, d - 1), imp = w * d + n;
  return htmlProblem(
    'concept-layout',
    `<div class="concept-card"><div class="concept-answer">${mixedD(w, n, d)} <span class="eq-txt">=</span> ${fracD(`${numBlank(w)} \u00d7 ${numBlank(d)} + ${numBlank(n)}`, d)} <span class="eq-txt">=</span> ${fracBlank(imp, d)}</div></div>`,
  );
}

export function genG32U5MixedToImproper(ctx = {}) {
  const d = pickDenominator(ctx, 2), w = rand(1, 4), n = rand(1, d - 1), imp = w * d + n;
  return htmlProblem('frac-row', `${mixedD(w, n, d)} <span class="eq-txt">=</span> ${fracBlank(imp, d)}`);
}
