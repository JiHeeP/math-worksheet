'use strict';

/**
 * 템플릿 시스템 통합 진입점 (파사드)
 *
 * 도메인별 템플릿 모듈을 합쳐 `T` 객체와 저수준 문제 생성 함수를 export 합니다.
 * - `./templates/primitives.js`     : htmlProblem, horizProblem, conceptProblem 등 저수준 래퍼
 * - `./templates/arithmetic.js`     : 자연수 사칙·혼합계산·가르기·나눗셈법·개념/관계/도형·PDF 격자
 * - `./templates/decimal.js`        : 소수 곱셈·나눗셈 세로셈/가로셈/계산 과정
 * - `./templates/fraction.js`       : 분수 비교/변환/통분/동분모/곱셈/나눗셈/넓이 모델
 * - `./templates/fraction-focus.js` : 분수의 곱셈 집중 연습 (보기 따라 풀기 · 틀린 풀이 고치기)
 * - `./templates/mul-principle.js`  : (두 자리)×(두 자리) 곱셈의 원리 6종
 */

export {
  htmlProblem, horizProblem, conceptProblem, modelCountProblem,
  relationProblem, shapeProblem,
} from './templates/primitives.js';

import { arithmeticTemplates } from './templates/arithmetic.js';
import { decimalTemplates } from './templates/decimal.js';
import { fractionTemplates } from './templates/fraction.js';
import { fractionFocusTemplates } from './templates/fraction-focus.js';
import { mulPrincipleTemplates } from './templates/mul-principle.js';

export const T = {
  ...arithmeticTemplates,
  ...decimalTemplates,
  ...fractionTemplates,
  ...fractionFocusTemplates,
  ...mulPrincipleTemplates,
};

/**
 * 단계 풀이 템플릿 → 단순 계산(식 = □ 한 줄) 템플릿 (2026-12-21)
 * 같은 문항 생성기로 '계산 과정' 학습지와 짝이 되는 '단순 계산' 학습지를 만든다.
 * 단계 풀이 템플릿에 compact(data) 가 있어야 한다.
 */
export function simpleCalc(stepTemplate) {
  if (!stepTemplate || typeof stepTemplate.compact !== 'function') {
    throw new Error('simpleCalc: compact(data) 가 있는 단계 풀이 템플릿이 필요함');
  }
  return {
    grid: 'practice', count: 15,
    compact: stepTemplate.compact,
    render: stepTemplate.compact,
  };
}

/**
 * 템플릿과 제너레이터를 결합하여 최종 제너레이터 함수를 만든다.
 */
export function bindTemplate(template, generator) {
  if (!template) return generator;
  const bound = (ctx = {}, problemIndex) => template.render(generator(ctx, problemIndex));
  bound._template = template;
  bound._generator = generator;
  return bound;
}
