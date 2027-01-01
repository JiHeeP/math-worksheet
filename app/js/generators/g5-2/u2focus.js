'use strict';

/**
 * 5학년 2학기 2단원 — 분수의 곱셈 '집중 연습' (2026-12-25)
 *
 *   보기 따라 풀기   : { left, right, phase }      phase = 'example' | 'blank' | 'solo'
 *   틀린 풀이 고치기 : { left, right, errorType }
 *
 * 주어지는 분수는 모두 기약분수. 그래서 '왼쪽 분자 ↔ 오른쪽 분모', '오른쪽 분자 ↔ 왼쪽 분모'
 * 두 짝만 약분하면 답이 바로 기약분수가 된다.
 */

import { rand, randChoice, gcd } from '../../utils.js';
import { pickBalanced } from '../../sheet-context.js';

/* 약분과 곱셈에 집중하도록 다른 학습지보다 작은 수를 쓴다. */
const LIMITS = {
  1: { fracD: [2, 6], intMax: 6, mixedD: [2, 4], wMax: 2 },
  2: { fracD: [3, 9], intMax: 9, mixedD: [2, 6], wMax: 2 },
  3: { fracD: [4, 12], intMax: 12, mixedD: [3, 9], wMax: 3 },
};

function limits(ctx) {
  return LIMITS[ctx.fractionStage] || LIMITS[2];
}

function reducedPart([dLo, dHi]) {
  let n, d;
  do {
    d = rand(dLo, dHi);
    n = rand(1, d - 1);
  } while (gcd(n, d) !== 1);
  return { n, d };
}

const properTerm = (ctx) => ({ kind: 'frac', ...reducedPart(limits(ctx).fracD) });
const mixedTerm = (ctx) => ({ kind: 'mixed', w: rand(1, limits(ctx).wMax), ...reducedPart(limits(ctx).mixedD) });
const intTerm = (ctx) => ({ kind: 'int', value: rand(2, limits(ctx).intMax) });

const PAIRS = {
  fracInt: (ctx) => ({ left: properTerm(ctx), right: intTerm(ctx) }),
  fracFrac: (ctx) => ({ left: properTerm(ctx), right: properTerm(ctx) }),
  mixedMixed: (ctx) => ({ left: mixedTerm(ctx), right: mixedTerm(ctx) }),
};

function asFraction(term) {
  if (term.kind === 'int') return { n: term.value, d: 1 };
  return { n: ((term.w || 0) * term.d) + term.n, d: term.d };
}

/** 곱하기 전에 약분할 수 있는 식인가 */
function canReduce({ left, right }) {
  const a = asFraction(left);
  const b = asFraction(right);
  return gcd(a.n, b.d) > 1 || gcd(b.n, a.d) > 1;
}

function sameTerm({ left, right }) {
  const a = asFraction(left);
  const b = asFraction(right);
  return a.n === b.n && a.d === b.d;
}

function pickPair(pairKind, ctx, accept) {
  let pair;
  do { pair = PAIRS[pairKind](ctx); } while (sameTerm(pair) || !accept(pair));
  return pair;
}

/* ── 보기 따라 풀기: 1번 = 보기, 2~4번 = 빈칸, 5번부터 = 혼자 ── */

function phaseOf(problemIndex) {
  const idx = Number(problemIndex);
  if (!Number.isInteger(idx) || idx < 1) return randChoice(['example', 'blank', 'solo']);
  if (idx === 1) return 'example';
  return idx <= 4 ? 'blank' : 'solo';
}

/** 보기에는 모든 단계가 나와야 한다: 답이 분수이고, 1보다 클 수 있는 식은 대분수로 바꾸는 줄까지 */
function showsEveryStep(pairKind) {
  return (pair) => {
    const a = asFraction(pair.left);
    const b = asFraction(pair.right);
    const num = a.n * b.n;
    const den = a.d * b.d;
    return canReduce(pair) && num % den !== 0 && (pairKind === 'fracFrac' || num > den);
  };
}

function guided(pairKind) {
  return (ctx = {}, problemIndex) => {
    const phase = phaseOf(problemIndex);
    const accept = phase === 'example' ? showsEveryStep(pairKind) : canReduce;
    return { ...pickPair(pairKind, ctx, accept), phase };
  };
}

export const genG52U2FocusFracIntGuided = guided('fracInt');
export const genG52U2FocusFracFracGuided = guided('fracFrac');
export const genG52U2FocusMixedMixedGuided = guided('mixedMixed');

/* ── 틀린 풀이 고치기: 학습지마다 두 유형을 반반 ──
   denominatorToo : 자연수를 분모에도 곱함
   sameSide       : 분자끼리 약분함
   partsOnly      : 자연수끼리, 분수끼리만 곱함
   notReduced     : 약분을 하지 않음 (값은 맞음) */

const ERROR_ACCEPTS = {
  denominatorToo: () => true,
  sameSide: ({ left, right }) => gcd(left.n, right.n) > 1,
  partsOnly: () => true,
  notReduced: canReduce,
};

function errorFix(pairKind, errorTypes) {
  return (ctx = {}, problemIndex) => {
    const errorType = pickBalanced(`g52u2focus:${pairKind}`, errorTypes, problemIndex);
    return { ...pickPair(pairKind, ctx, ERROR_ACCEPTS[errorType]), errorType };
  };
}

export const genG52U2FocusFracIntErrorFix = errorFix('fracInt', ['denominatorToo', 'notReduced']);
export const genG52U2FocusFracFracErrorFix = errorFix('fracFrac', ['sameSide', 'notReduced']);
export const genG52U2FocusMixedMixedErrorFix = errorFix('mixedMixed', ['partsOnly', 'notReduced']);
