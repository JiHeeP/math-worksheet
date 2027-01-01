'use strict';

/**
 * 한 장(시트) 단위 생성 컨텍스트
 *
 * - 한 장 안에서 숫자/식이 중복되지 않도록 추적 (`generateWithUnique`)
 * - 문항 번호 기준 유형 균등 배분 (`pickBalanced`)
 *
 * DOM 에 의존하지 않는 순수 로직으로 작성되어 브라우저와 Node.js 검증 환경 모두에서 동일하게 동작합니다.
 */

import { rand, randChoice } from './utils.js';

const balancedBlocks = new Map();
const sheetContext = { usedNumbers: new Set() };

/**
 * 유형 섞기: 문항 번호(problemIndex) 기준으로 유형을 고르게 배분.
 * options 개수(k)만큼 문항을 한 묶음으로 보고, 묶음마다 유형 순서를 섞는다.
 * problemIndex 가 없으면(회귀 테스트 등) 무작위로 하나 고른다.
 */
export function pickBalanced(key, options, problemIndex) {
  const idx = Number(problemIndex);
  if (!Number.isInteger(idx) || idx < 1) return randChoice(options);
  const k = options.length;
  const block = Math.floor((idx - 1) / k);
  const pos = (idx - 1) % k;
  let cached = balancedBlocks.get(key);
  if (pos === 0 || !cached || cached.block !== block) {
    const order = options.slice();
    for (let i = order.length - 1; i > 0; i--) {
      const j = rand(0, i);
      [order[i], order[j]] = [order[j], order[i]];
    }
    cached = { block, order };
    balancedBlocks.set(key, cached);
  }
  return cached.order[pos];
}

export function resetSheetContext() {
  sheetContext.usedNumbers.clear();
  balancedBlocks.clear();
}

function sheetHasAny(nums) {
  for (const n of nums) {
    if (sheetContext.usedNumbers.has(n)) return true;
  }
  return false;
}

function markSheetNumbers(nums) {
  nums.forEach((n) => sheetContext.usedNumbers.add(n));
}

/**
 * HTML 문자열에서 정답 영역([data-ans])의 텍스트와 태그를 제거한 뒤
 * 문제 본문에 등장하는 숫자 토큰만 추출한다 (DOM 미의존).
 */
function stripAnswerElementsAndTags(html) {
  // 1) data-ans 속성을 가진 단일 요소(<tag ... data-ans="...">...</tag>) 제거
  //    중첩 span(예: small-box-answer, frac-focus-answer-box)은 최대 2단계까지 정리
  let cleaned = html;
  for (let pass = 0; pass < 2; pass++) {
    cleaned = cleaned.replace(
      /<([a-zA-Z0-9-]+)\b[^>]*\bdata-ans="[^"]*"[^>]*>(?:[^<]|<(?!\/\1\b)[^>]*>[^<]*<\/[^>]+>)*<\/\1>/g,
      '',
    );
  }
  // 2) 나머지 HTML/SVG 태그 제거
  //    태그를 공백이 아니라 빈 문자열로 지운다. 분수 10/12 가 '1012' 한 덩어리로 남아야 '같은 분수' 를 거를 수 있다.
  //    공백을 넣으면 10, 12 로 쪼개져 쓸 수 있는 수가 금방 바닥나고, 같은 문제가 반복된다.
  return cleaned.replace(/<[^>]+>/g, '');
}

function extractProblemNumbers(problem) {
  if (!problem || typeof problem !== 'object') return [];
  if (Array.isArray(problem.uniqueKeys)) return problem.uniqueKeys;

  if (problem.kind === 'pdfGrid') {
    if (Number.isFinite(problem.num1) && Number.isFinite(problem.num2)) {
      return [`${problem.num1}${problem.op || 'x'}${problem.num2}`];
    }
    if (Number.isFinite(problem.dvsr) && Number.isFinite(problem.dvnd)) {
      return [`${problem.dvnd}/${problem.dvsr}`];
    }
    return [];
  }
  if (problem.kind === 'vertical' || problem.kind === 'decimalVertical') {
    const out = [];
    if (Number.isFinite(Number(problem.num1))) out.push(Number(problem.num1));
    if (Number.isFinite(Number(problem.num2))) out.push(Number(problem.num2));
    return out;
  }
  if (problem.kind === 'longdiv' || problem.kind === 'decimalLongDiv') {
    const out = [];
    if (Number.isFinite(Number(problem.dvsr))) out.push(Number(problem.dvsr));
    if (Number.isFinite(Number(problem.dvnd))) out.push(Number(problem.dvnd));
    return out;
  }
  if (problem.kind === 'html' && typeof problem.html === 'string') {
    const text = stripAnswerElementsAndTags(problem.html);
    const matches = text.match(/\d+/g);
    if (!matches) return [];
    return matches.map(Number);
  }
  return [];
}

export function generateWithUnique(generatorFn, maxAttempts = 80) {
  for (let i = 0; i < maxAttempts; i++) {
    const problem = generatorFn();
    const nums = extractProblemNumbers(problem);
    if (nums.length === 0 || !sheetHasAny(nums)) {
      markSheetNumbers(nums);
      return problem;
    }
  }
  const problem = generatorFn();
  markSheetNumbers(extractProblemNumbers(problem));
  return problem;
}
