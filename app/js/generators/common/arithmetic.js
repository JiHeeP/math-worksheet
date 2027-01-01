'use strict';

/**
 * 공용 자연수 사칙연산(세로셈 격자 · 기초 나눗셈) 순수 데이터 생성기
 *
 * 2-1, 3-1, 3-2, 4-1 본단원에서 원본으로 사용하고,
 * 5-1 등 상위 학기에서는 `선수복제()`로 재사용합니다.
 * HTML 문자열을 만들지 않고 순수 데이터만 반환합니다.
 */

import { rand } from '../../utils.js';

export function genAdd2dGrid() {
  const a = rand(11, 89), b = rand(11, 99 - a);
  return { num1: a, num2: b, op: '+', ans: a + b };
}

export function genSub2dGrid() {
  const b = rand(11, 49), a = b + rand(10, 50);
  return { num1: a, num2: b, op: '\u2212', ans: a - b };
}

export function genAdd3dGrid() {
  const a = rand(100, 499), b = rand(100, 400);
  return { num1: a, num2: b, op: '+', ans: a + b };
}

export function genSub3dGrid() {
  const b = rand(100, 399), a = b + rand(10, 300);
  return { num1: a, num2: b, op: '\u2212', ans: a - b };
}

export function genMul2d1dGrid() {
  const a = rand(12, 99), b = rand(2, 9);
  return { num1: a, num2: b, op: '\u00d7', ans: a * b };
}

export function genMul2d2dGrid() {
  const a = rand(12, 45), b = rand(11, 25);
  return { num1: a, num2: b, op: '\u00d7', ans: a * b };
}

/**
 * 두 자리 × 두 자리 — 난이도 상 (모든 자리 계산에서 올림)
 */
export function isMul2d2dAllCarry(a, b) {
  const A = Math.floor(a / 10), B = a % 10, C = Math.floor(b / 10), D = b % 10;
  if (A < 1 || C < 1) return false;
  if (B * D < 10) return false;
  if (A * D + Math.floor(B * D / 10) < 10) return false;
  if (B * C < 10) return false;
  if (A * C + Math.floor(B * C / 10) < 10) return false;
  const p1 = a * D, p2 = a * C;
  const tensSum = Math.floor(p1 / 10) % 10 + p2 % 10;
  if (tensSum < 10) return false;
  const hundredsSum = Math.floor(p1 / 100) % 10 + Math.floor(p2 / 10) % 10 + Math.floor(tensSum / 10);
  if (hundredsSum < 10) return false;
  return true;
}

export function genMul2d2dHardGrid() {
  let a, b;
  do {
    a = rand(22, 99);
    b = rand(22, 99);
  } while (!isMul2d2dAllCarry(a, b));
  return { num1: a, num2: b, op: '\u00d7', ans: a * b };
}

export function genMul3d2dGrid() {
  const a = rand(100, 399), b = rand(11, 25);
  return { num1: a, num2: b, op: '\u00d7', ans: a * b };
}

export function genDiv2d1dGrid() {
  const dvsr = rand(2, 9), dvnd = rand(10, 99);
  return { dvsr, dvnd, quot: Math.floor(dvnd / dvsr), rem: dvnd % dvsr };
}

export function genDiv2d1dNoRemGrid() {
  const dvsr = rand(2, 9), q = rand(3, Math.floor(99 / dvsr)), dvnd = dvsr * q;
  return { dvsr, dvnd, quot: q, rem: 0 };
}

export function genDiv2d1dRemGrid() {
  const dvsr = rand(2, 9), q = rand(3, Math.floor((99 - dvsr + 1) / dvsr));
  const r = rand(1, dvsr - 1), dvnd = dvsr * q + r;
  if (dvnd > 99) return genDiv2d1dRemGrid();
  return { dvsr, dvnd, quot: q, rem: r };
}

export function genDiv3d1dGrid() {
  const dvsr = rand(2, 9), dvnd = rand(100, 999);
  return { dvsr, dvnd, quot: Math.floor(dvnd / dvsr), rem: dvnd % dvsr };
}

export function genDiv3d2dGrid() {
  const dvsr = rand(11, 30), dvnd = rand(100, 999), quot = Math.floor(dvnd / dvsr);
  if (quot < 10) return genDiv3d2dGrid();
  return { dvsr, dvnd, quot, rem: dvnd % dvsr };
}

export function genDiv2dHoriz() {
  const b = rand(11, 25), q = rand(10, 30);
  return { expr: `${b * q} \u00f7 ${b}`, ans: q };
}

export function genDivOneDigit() {
  const b = rand(2, 9), q = rand(2, 9);
  return { expr: `${b * q} \u00f7 ${b}`, ans: q };
}
