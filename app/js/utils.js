'use strict';

/**
 * 순수 수학 · 한국어 조사 · 난이도 범위 유틸리티
 *
 * 부수 효과(전역 상태)와 브라우저 DOM 의존성이 없는 순수 함수만 보관합니다.
 */

export function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randChoice(items) {
  return items[rand(0, items.length - 1)];
}

/** 순서를 섞은 새 배열 (원본은 그대로) */
export function shuffled(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function gcd(a, b) {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

export function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
}

export function simplify(n, d) {
  const g = gcd(Math.abs(n), Math.abs(d));
  return [n / g, d / g];
}

/**
 * 수를 소리 내어 읽을 때 끝에 받침이 있는지.
 * 일·삼·육·칠·팔 → 받침 있음, 이·사·오·구 → 없음.
 * 끝자리가 0이면 십·백·천·만 으로 끝나므로 모두 받침 있음.
 */
export function numHasBatchim(n) {
  const last = Math.abs(Number(n)) % 10;
  if (last === 0) return true;
  return [1, 3, 6, 7, 8].includes(last);
}

/** 수 뒤에 붙는 조사 (예: `${n}${josa.eunNeun(n)}` → 32는, 26은) */
export const josa = {
  eunNeun: (n) => (numHasBatchim(n) ? '은' : '는'),
  gwaWa: (n) => (numHasBatchim(n) ? '과' : '와'),
  eulReul: (n) => (numHasBatchim(n) ? '을' : '를'),
  ieyo: (n) => (numHasBatchim(n) ? '이에요' : '예요'),
  // ㄹ 받침(일·칠·팔)은 '로': 2로, 7로, 8로 / 3으로, 6으로, 10으로
  euroRo: (n) => ([0, 3, 6].includes(Math.abs(Number(n)) % 10) ? '으로' : '로'),
};

/**
 * 자릿값 가르기 식의 항 — 0인 자리는 빼고 ' + ' 로 잇는다.
 * 예: [800, 0, 2] → '800 + 2'  ('800 + 00 + 2' 처럼 쓰지 않기 위해)
 */
export function expandedTerms(values) {
  return values.filter((v) => v > 0).join(' + ');
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function factorsOf(n) {
  const result = [];
  for (let i = 1; i <= n; i++) {
    if (n % i === 0) result.push(i);
  }
  return result;
}

export function multiplesOf(n, count) {
  return Array.from({ length: count }, (_, idx) => n * (idx + 1));
}

/* ── 숫자 난이도 단계 ── */

// 자연수 단계: 피연산자 정수 범위 [lo, hi]
export function numberRangeForStage(stage) {
  if (stage === 1) return [1, 20];
  if (stage === 3) return [50, 99];
  return [20, 50];
}

// 진분수 / 분수 곱셈·나눗셈 / 단일 분수 단계: 분모 범위
export function properFracLimitsForStage(stage) {
  if (stage === 1) return { dMin: 2, dMax: 10 };
  if (stage === 3) return { dMin: 6, dMax: 14 };
  return { dMin: 4, dMax: 12 };
}

// 분모 다른 분수(통분), 약분 단계: 분모 범위
export function lcdFracLimitsForStage(stage) {
  if (stage === 1) return { dMin: 2, dMax: 8 };
  if (stage === 3) return { dMin: 10, dMax: 50 };
  return { dMin: 6, dMax: 20 };
}

export function relatedDenominatorPair(dMin, dMax) {
  for (let tries = 0; tries < 200; tries++) {
    const d1 = rand(dMin, dMax);
    const d2 = rand(dMin, dMax);
    if (d1 !== d2 && gcd(d1, d2) > 1) return { d1, d2 };
  }

  for (let d1 = dMin; d1 <= dMax; d1++) {
    for (let d2 = dMin; d2 <= dMax; d2++) {
      if (d1 !== d2 && gcd(d1, d2) > 1) return { d1, d2 };
    }
  }

  return { d1: dMin, d2: dMin + 1 };
}

// 대분수 자연수부 단계
export function mixedWholeForStage(stage) {
  if (stage === 1) return { wMin: 1, wMax: 3 };
  if (stage === 3) return { wMin: 3, wMax: 6 };
  return { wMin: 2, wMax: 5 };
}
