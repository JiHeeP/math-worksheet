'use strict';

import { rand, numberRangeForStage } from '../../utils.js';

/* ── 5-1 1단원 본단원 (자연수의 혼합계산) ──
   { expr, ans } 순수 데이터만 반환. 같은 생성기를 두 학습지가 함께 쓴다.
     연산 집중 → T.horizontal (식 = □) / 계산 과정 → T.mixedCalcStep (한 단계씩 줄을 바꿔 쓰기) */

export function genU1MainAddSubOrder(ctx = {}) {
  const [lo, hi] = numberRangeForStage(ctx.numberStage || 2);
  const minOp = Math.max(1, lo);
  const type = rand(1, 4);
  if (type === 1) {
    const a = rand(minOp, hi);
    const b = rand(minOp, hi);
    const c = rand(minOp, Math.min(a + b - 1, hi));
    return { expr: `${a} + ${b} \u2212 ${c}`, ans: a + b - c };
  }
  if (type === 2) {
    const a = rand(Math.max(minOp + 1, 2), hi);
    const b = rand(minOp, a - 1);
    const c = rand(minOp, hi);
    return { expr: `${a} \u2212 ${b} + ${c}`, ans: a - b + c };
  }
  if (type === 3) {
    const a = rand(minOp, hi);
    const b = rand(minOp, hi);
    const c = rand(minOp, hi);
    const d = rand(minOp, Math.min(a + b + c - 1, hi));
    return { expr: `${a} + ${b} + ${c} \u2212 ${d}`, ans: a + b + c - d };
  }
  // a \u2212 b \u2212 c: a > b + c
  let b, c, tries = 0;
  do {
    b = rand(minOp, Math.max(minOp, Math.floor(hi / 2)));
    c = rand(minOp, Math.max(minOp, Math.floor(hi / 2)));
    tries++;
  } while (b + c + 1 > hi && tries < 30);
  if (b + c + 1 > hi) return genU1MainAddSubOrder(ctx);
  const a = rand(b + c + 1, hi);
  return { expr: `${a} \u2212 ${b} \u2212 ${c}`, ans: a - b - c };
}

export function genU1MainAddSubParen(ctx = {}) {
  const [lo, hi] = numberRangeForStage(ctx.numberStage || 2);
  const minOp = Math.max(1, lo);
  const type = rand(1, 3);
  if (type === 1) {
    // a \u2212 (b + c): a > b + c
    let b, c, tries = 0;
    do {
      b = rand(minOp, Math.max(minOp, Math.floor(hi / 2)));
      c = rand(minOp, Math.max(minOp, Math.floor(hi / 2)));
      tries++;
    } while (b + c + 1 > hi && tries < 30);
    if (b + c + 1 > hi) return genU1MainAddSubParen(ctx);
    const a = rand(b + c + 1, hi);
    return { expr: `${a} \u2212 (${b} + ${c})`, ans: a - (b + c) };
  }
  if (type === 2) {
    const a = rand(minOp, hi);
    const c = rand(minOp, Math.max(minOp, Math.floor(hi / 2)));
    const b = rand(c + 1, hi);
    return { expr: `${a} + (${b} \u2212 ${c})`, ans: a + (b - c) };
  }
  // a \u2212 (b \u2212 c)
  const b = rand(Math.max(minOp + 1, 2), hi);
  const c = rand(minOp, b - 1);
  const innerDiff = b - c;
  const a = rand(innerDiff + 1, hi);
  return { expr: `${a} \u2212 (${b} \u2212 ${c})`, ans: a - innerDiff };
}

export function genU1MainAddSubParenOrder(ctx = {}) { return rand(1, 2) === 1 ? genU1MainAddSubOrder(ctx) : genU1MainAddSubParen(ctx); }

export function genU1MainMulDivOrder(ctx = {}) {
  // \uacf1\uc148\u00b7\ub098\ub217\uc148\uc740 \ub2e8\uc218\uac00 [2, 9] \ub85c \uc881\uc74c. stage \ub294 \uccab \ud53c\uc2b9\uc218 a (\ub610\ub294 \uc2dd\uc758 \ud569) \uc5d0 \uc801\uc6a9.
  const [lo, hi] = numberRangeForStage(ctx.numberStage || 2);
  const aMax = Math.max(2, Math.min(hi, 9));
  const aMin = Math.max(2, Math.min(lo, aMax));
  const type = rand(1, 3);
  if (type === 1) { const a = rand(aMin, aMax), c = rand(2, 8), k = rand(2, 6), b = c * k; return { expr: `${a} \u00d7 ${b} \u00f7 ${c}`, ans: a * k }; }
  if (type === 2) { const d = rand(2, 9), q = rand(aMin, aMax), c = rand(2, 9); return { expr: `${q * d} \u00f7 ${d} \u00d7 ${c}`, ans: q * c }; }
  const a = rand(2, Math.min(aMax, 6)), b = rand(2, 6), c = rand(2, 8), k = rand(2, 5), d = c * k; return { expr: `${a} \u00d7 ${b} \u00d7 ${d} \u00f7 ${c}`, ans: a * b * k };
}

export function genU1MainMulDivParen() {
  const type = rand(1, 3);
  if (type === 1) { const a = rand(2, 6), b = rand(2, 6), c = rand(2, 8), k = rand(2, 5); return { expr: `${a} \u00d7 (${b} \u00d7 ${k * c}) \u00f7 ${c}`, ans: a * b * k }; }
  if (type === 2) { const a = rand(10, 50), b = rand(2, 9), c = rand(2, 9); return { expr: `(${a * b} \u00f7 ${b}) \u00d7 ${c}`, ans: a * c }; }
  // a ÷ (b × c) × e — 괄호 안을 먼저 곱해야 나누어떨어진다. 중간값 모두 자연수 (예전 식은 18 ÷ 12 처럼 중간값이 분수였음)
  const b = rand(2, 5), c = rand(2, 5), q = rand(2, 6), e = rand(2, 6); return { expr: `${q * b * c} \u00f7 (${b} \u00d7 ${c}) \u00d7 ${e}`, ans: q * e };
}

export function genU1MainMulDivMix() { return rand(1, 2) === 1 ? genU1MainMulDivOrder() : genU1MainMulDivParen(); }

export function genU1MainAddSubMulOrder() {
  const type = rand(1, 4);
  if (type === 1) { const a = rand(10, 60), b = rand(2, 9), c = rand(2, 9); return { expr: `${a} + ${b} \u00d7 ${c}`, ans: a + (b * c) }; }
  if (type === 2) { const a = rand(3, 9), b = rand(4, 9), c = rand(5, (a * b) - 1); return { expr: `${a} \u00d7 ${b} \u2212 ${c}`, ans: (a * b) - c }; }
  if (type === 3) { const a = rand(2, 9), b = rand(2, 9), c = rand(10, 50); return { expr: `${a} \u00d7 ${b} + ${c}`, ans: a * b + c }; }
  const a = rand(30, 80), b = rand(2, 9), c = rand(2, 9), result = a - b * c;
  if (result <= 0) return genU1MainAddSubMulOrder();
  return { expr: `${a} \u2212 ${b} \u00d7 ${c}`, ans: result };
}

export function genU1MainAddSubMulParen() {
  const type = rand(1, 3);
  if (type === 1) { const a = rand(10, 40), b = rand(10, 40), c = rand(2, 6); return { expr: `(${a} + ${b}) \u00d7 ${c}`, ans: (a + b) * c }; }
  if (type === 2) { const a = rand(20, 60), b = rand(10, a - 1), c = rand(2, 6); return { expr: `(${a} \u2212 ${b}) \u00d7 ${c}`, ans: (a - b) * c }; }
  const a = rand(2, 9), b = rand(10, 40), c = rand(10, 40); return { expr: `${a} \u00d7 (${b} + ${c})`, ans: a * (b + c) };
}

export function genU1MainAddSubMul() { return rand(1, 2) === 1 ? genU1MainAddSubMulOrder() : genU1MainAddSubMulParen(); }

export function genU1MainAddSubDivOrder() {
  const type = rand(1, 4);
  if (type === 1) { const a = rand(30, 90), b = rand(10, 40), d = rand(2, 9), q = rand(2, 9); return { expr: `${a} + ${b} \u2212 ${q * d} \u00f7 ${d}`, ans: a + b - q }; }
  if (type === 2) { const a = rand(50, 90), b = rand(10, 30), d = rand(2, 9), q = rand(2, 8); return { expr: `${a} \u2212 ${b} + ${q * d} \u00f7 ${d}`, ans: a - b + q }; }
  if (type === 3) { const a = rand(20, 60), d = rand(2, 9), q = rand(2, 9); return { expr: `${a} + ${q * d} \u00f7 ${d}`, ans: a + q }; }
  const a = rand(50, 99), d = rand(2, 9), q = rand(2, 9); return { expr: `${a} \u2212 ${q * d} \u00f7 ${d}`, ans: a - q };
}

export function genU1MainAddSubDivParen() {
  const type = rand(1, 3);
  if (type === 1) { const d = rand(2, 9), q = rand(3, 12), s1 = rand(1, q * d - 1), s2 = q * d - s1; return { expr: `(${s1} + ${s2}) \u00f7 ${d}`, ans: q }; }
  if (type === 2) { const d = rand(2, 9), q = rand(2, 10), b = rand(1, 30), a = q * d + b; return { expr: `(${a} \u2212 ${b}) \u00f7 ${d}`, ans: q }; }
  // a − (s1 + s2) ÷ d — 괄호 학습지이므로 괄호가 꼭 들어가게 (예전 식 'q1d ÷ d + q2d ÷ d' 는 괄호가 없었음)
  const d = rand(2, 9), q = rand(2, 10), s1 = rand(1, q * d - 1), s2 = q * d - s1, a = rand(q + 1, q + 40); return { expr: `${a} \u2212 (${s1} + ${s2}) \u00f7 ${d}`, ans: a - q };
}

export function genU1MainAddSubDiv() { return rand(1, 2) === 1 ? genU1MainAddSubDivOrder() : genU1MainAddSubDivParen(); }

export function genU1MainMixOrder(ctx = {}) {
  const [lo, hi] = numberRangeForStage(ctx.numberStage || 2);
  const minOp = Math.max(1, lo);
  const type = rand(1, 3);
  if (type === 1) {
    const a = rand(minOp, hi), b = rand(2, 9), c = rand(2, 6), d = rand(2, 8);
    const qMax = Math.min(8, a + b * c - 1);
    if (qMax < 2) return genU1MainMixOrder(ctx);
    const q = rand(2, qMax);
    return { expr: `${a} + ${b} \u00d7 ${c} \u2212 ${q * d} \u00f7 ${d}`, ans: a + (b * c) - q };
  }
  if (type === 2) {
    const b = rand(2, 5), c = rand(2, 5), d = rand(2, 8), q = rand(2, 6);
    const aLo = Math.max(minOp, b * c + 1);
    const aHi = Math.max(aLo, hi);
    const a = rand(aLo, aHi);
    return { expr: `${a} \u2212 ${b} \u00d7 ${c} + ${q * d} \u00f7 ${d}`, ans: a - (b * c) + q };
  }
  const a = rand(2, 9), b = rand(2, 9), c = rand(2, 8), k = rand(2, 5);
  const dMax = Math.max(1, Math.min(hi, a * b + k - 1));
  const d = rand(1, dMax);
  return { expr: `${a} \u00d7 ${b} + ${k * c} \u00f7 ${c} \u2212 ${d}`, ans: a * b + k - d };
}

export function genU1MainMixParen(ctx = {}) {
  const [lo, hi] = numberRangeForStage(ctx.numberStage || 2);
  const minOp = Math.max(1, lo);
  const halfHi = Math.max(minOp, Math.floor(hi / 2));
  const type = rand(1, 3);
  if (type === 1) {
    const a = rand(minOp, halfHi), b = rand(minOp, halfHi), c = rand(2, 5), d = rand(2, 7);
    const qMax = Math.min(6, (a + b) * c - 1);
    if (qMax < 2) return genU1MainMixParen(ctx);
    const q = rand(2, qMax);
    return { expr: `(${a} + ${b}) \u00d7 ${c} \u2212 ${q * d} \u00f7 ${d}`, ans: (a + b) * c - q };
  }
  if (type === 2) {
    const a = rand(2, 6), b = rand(2, 6), ab = a * b;
    const d = rand(2, 8), q = rand(2, 6);
    const c = rand(q + 1, q + ab - 1);
    return { expr: `${a} \u00d7 ${b} \u2212 (${c} \u2212 ${q * d} \u00f7 ${d})`, ans: ab - (c - q) };
  }
  const a = rand(minOp, halfHi), b = rand(minOp, halfHi), c = rand(2, 5), d = rand(2, 7), q = rand(2, 6);
  return { expr: `(${a} + ${b}) \u00d7 ${c} + ${q * d} \u00f7 ${d}`, ans: (a + b) * c + q };
}

export function genU1MainMix(ctx = {}) { return rand(1, 2) === 1 ? genU1MainMixOrder(ctx) : genU1MainMixParen(ctx); }
