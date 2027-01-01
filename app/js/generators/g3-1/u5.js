'use strict';

/**
 * 3학년 1학기 5단원 — 길이와 시간
 * 순수 데이터 { expr, ans, unit } 반환 (T.horizontal 바인딩)
 */

import { rand } from '../../utils.js';

export function genG31U5UnitConvert() {
  const type = rand(1, 4);
  if (type === 1) { const m = rand(1, 9); return { expr: `${m} m`, ans: m * 100, unit: 'cm' }; }
  if (type === 2) { const c = rand(1, 9) * 100; return { expr: `${c} cm`, ans: c / 100, unit: 'm' }; }
  if (type === 3) { const km = rand(1, 5); return { expr: `${km} km`, ans: km * 1000, unit: 'm' }; }
  const m = rand(1, 5) * 1000;
  return { expr: `${m} m`, ans: m / 1000, unit: 'km' };
}

export function genG31U5LenSumDiff() {
  const a = rand(10, 90), b = rand(10, 90);
  if (rand(1, 2) === 1) return { expr: `${a} cm + ${b} cm`, ans: a + b, unit: 'cm' };
  const big = Math.max(a, b), small = Math.min(a, b);
  return { expr: `${big} cm \u2212 ${small} cm`, ans: big - small, unit: 'cm' };
}
