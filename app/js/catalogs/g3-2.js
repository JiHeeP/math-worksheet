'use strict';

/**
 * 3학년 2학기 카탈로그
 *
 * 현재 구현 단원:
 *   1단원 곱셈 — 두 자리 × 두 자리 (세로셈, 난이도 중·상) + 곱셈의 원리 6종
 *   2단원 나눗셈 — 두/세 자리 ÷ 한 자리 (세로셈, 나머지 ±)
 *   4단원 분수 — 분모 같은 분수 비교, 가분수 ↔ 대분수
 */

import { defineUnit, 차시, 학습지 } from '../catalog-builder.js';
import { T } from '../templates.js';

import {
  genMul2d2dGrid, genMul2d2dHardGrid,
  genDiv2d1dGrid, genDiv2d1dNoRemGrid, genDiv2d1dRemGrid, genDiv3d1dGrid,
} from '../generators/common/arithmetic.js';
import {
  genG32U1Mul2d2dPrinciple, genG32U1Mul2d2dErrorFix,
  genG32U1Mul3d1dNoCarry, genG32U1Mul3d1dCarry1, genG32U1Mul3d1dCarryMany,
  genG32U1MulTensTens, genG32U1MulOnesTensOnes, genG32U1MulEstimate,
} from '../generators/g3-2/u1.js';
import {
  genG32U3DivTens,
  genG32U3Div2d1dNoBringNoRem, genG32U3Div2d1dBringNoRem,
  genG32U3Div2d1dNoBringRem, genG32U3Div2d1dBringRem,
  genG32U3DivCheck,
} from '../generators/g3-2/u3.js';
import {
  genG32U5FracSameDenCmp, genG32U5ImproperToMixed, genG32U5ImproperToMixedProcess,
  genG32U5MixedToImproper, genG32U5MixedToImproperProcess,
} from '../generators/g3-2/u5.js';

const GRADE_ID = 'g3-2';

/**
 * (두 자리 수) × (두 자리 수) 곱셈의 원리 학습지 6종 (배우는 순서대로).
 * 5-2 '곱셈과 나눗셈' 총연습에서도 같은 목록을 쓰므로 함수로 export.
 */
export function mul2d2dPrincipleSheets(idPrefix) {
  const id = (suffix) => ({ id: `${idPrefix}_mul_principle_${suffix}` });
  return [
    학습지('곱셈 원리 ① (두 자리 수) × (몇십) — 0을 붙이는 까닭', T.mul2d2dTens, genG32U1Mul2d2dPrinciple, id('tens')),
    학습지('곱셈 원리 ② 넓이 그림으로 알아보기', T.mul2d2dArea, genG32U1Mul2d2dPrinciple, id('area')),
    학습지('곱셈 원리 ③ 자릿값으로 갈라서 계산하기', T.mul2d2dSplit, genG32U1Mul2d2dPrinciple, id('split')),
    학습지('곱셈 원리 ④ 세로셈 — 두 줄로 나누어 쓰기', T.mul2d2dVertical, genG32U1Mul2d2dPrinciple, id('vertical')),
    학습지('곱셈 원리 ⑤ 틀린 풀이 고치기', T.mul2d2dErrorFix, genG32U1Mul2d2dErrorFix, { ...id('error_fix'), layout: { countMultiple: 2 } }),
    학습지('곱셈 원리 ⑥ 문장으로 설명하기 (빈칸 채우기)', T.mul2d2dSentence, genG32U1Mul2d2dPrinciple, id('sentence')),
  ];
}

const u1 = defineUnit(GRADE_ID, 'u1', '곱셈', [
  차시('(세 자리 수) × (한 자리 수)', { grid: 'standard', count: 15, layout: 'pdfMul3d1d' }, [
    학습지('(세 자리 수) × (한 자리 수) (올림 없음)', T.pdfMulShort, genG32U1Mul3d1dNoCarry, { id: 'u1_main_mul_3d1d_c0' }),
    학습지('(세 자리 수) × (한 자리 수) (올림 1번)', T.pdfMulShort, genG32U1Mul3d1dCarry1, { id: 'u1_main_mul_3d1d_c1' }),
    학습지('(세 자리 수) × (한 자리 수) (올림 여러 번)', T.pdfMulShort, genG32U1Mul3d1dCarryMany, { id: 'u1_main_mul_3d1d_cn' }),
  ]),
  차시('(몇십) × (몇십), (몇) × (몇십몇)', { grid: 'standard', count: 20 }, [
    학습지('(몇십) × (몇십), (몇십몇) × (몇십)', genG32U1MulTensTens, { id: 'u1_main_mul_tens_tens', layout: { countMultiple: 2 } }),
    학습지('(몇) × (몇십몇)', genG32U1MulOnesTensOnes, { id: 'u1_main_mul_ones_2d' }),
  ]),
  차시('곱셈 어림셈', { grid: 'practice', count: 12 }, [
    학습지('곱셈 어림셈 (몇백으로 어림하기)', genG32U1MulEstimate, { id: 'u1_main_mul_estimate' }),
  ]),
  차시('두 자리 × 두 자리 곱셈의 원리', mul2d2dPrincipleSheets('u1_main')),
  차시('1차시 두 자리 × 두 자리 (세로셈)', { grid: 'standard', count: 12, layout: 'pdfMul2d2d' }, [
    학습지('두 자리 × 두 자리 (세로셈, 난이도 중)', T.pdfMulLong, genMul2d2dGrid, { id: 'u1_main_mul_2d2d' }),
    학습지('두 자리 × 두 자리 (세로셈, 난이도 상 · 모든 자리 올림)', T.pdfMulLong, genMul2d2dHardGrid, { id: 'u1_main_mul_2d2d_hard' }),
  ]),
]);

const u3 = defineUnit(GRADE_ID, 'u3', '나눗셈', [
  차시('(몇십) ÷ (몇)', { grid: 'standard', count: 12 }, [
    학습지('(몇십) ÷ (몇) (내림 없음·있음)', T.pdfDiv, genG32U3DivTens, { id: 'u3_main_div_tens', layout: { preset: 'pdfDiv2d1d', countMultiple: 2 } }),
  ]),
  차시('(몇십몇) ÷ (몇), 내림·나머지 단계별', { grid: 'standard', count: 12, layout: 'pdfDiv2d1d' }, [
    학습지('(몇십몇) ÷ (몇) (내림 없음, 나머지 없음)', T.pdfDiv, genG32U3Div2d1dNoBringNoRem, { id: 'u3_main_div_2d1d_nb' }),
    학습지('(몇십몇) ÷ (몇) (내림 있음, 나머지 없음)', T.pdfDiv, genG32U3Div2d1dBringNoRem, { id: 'u3_main_div_2d1d_b' }),
    학습지('(몇십몇) ÷ (몇) (내림 없음, 나머지 있음)', T.pdfDiv, genG32U3Div2d1dNoBringRem, { id: 'u3_main_div_2d1d_nb_rem' }),
    학습지('(몇십몇) ÷ (몇) (내림 있음, 나머지 있음)', T.pdfDiv, genG32U3Div2d1dBringRem, { id: 'u3_main_div_2d1d_b_rem' }),
  ]),
  차시('나눗셈 계산 결과 확인하기', { grid: 'practice', count: 10 }, [
    학습지('나머지가 있는 나눗셈 검산하기', genG32U3DivCheck, { id: 'u3_main_div_check' }),
  ]),
  차시('1차시 두 자리 ÷ 한 자리 (세로셈)', { grid: 'standard', count: 12, layout: 'pdfDiv2d1d' }, [
    학습지('두 자리 ÷ 한 자리 (세로셈)', T.pdfDiv, genDiv2d1dGrid, { id: 'u3_main_div_2d1d' }),
  ]),
  차시('2차시 두 자리 ÷ 한 자리 (나머지 없음)', { grid: 'standard', count: 12, layout: 'pdfDiv2d1d' }, [
    학습지('두 자리 ÷ 한 자리 (나머지 없음)', T.pdfDiv, genDiv2d1dNoRemGrid, { id: 'u3_main_div_norem' }),
  ]),
  차시('3차시 두 자리 ÷ 한 자리 (나머지 있음)', { grid: 'standard', count: 12, layout: 'pdfDiv2d1d' }, [
    학습지('두 자리 ÷ 한 자리 (나머지 있음)', T.pdfDiv, genDiv2d1dRemGrid, { id: 'u3_main_div_rem' }),
  ]),
  차시('4차시 세 자리 ÷ 한 자리 (세로셈)', { grid: 'divgrid', count: 9, layout: 'pdfDiv3d1d' }, [
    학습지('세 자리 ÷ 한 자리 (세로셈)', T.pdfDiv, genDiv3d1dGrid, { id: 'u3_main_div_3d1' }),
  ]),
]);

const u5 = defineUnit(GRADE_ID, 'u5', '분수', [
  차시('1차시 분모가 같은 분수의 크기 비교', { grid: 'practice', count: 15 }, [
    학습지('분모 같은 분수 크기 비교', genG32U5FracSameDenCmp, { id: 'u5_main_frac_cmp' }),
  ]),
  차시('2차시 대분수 → 가분수 변환 (과정 연습)', { grid: 'concept', count: 8 }, [
    학습지('대분수 → 가분수 (과정 연습)', genG32U5MixedToImproperProcess, { id: 'u5_main_mixed_to_improper_process' }),
  ]),
  차시('3차시 가분수 → 대분수 변환 (과정 연습)', { grid: 'concept', count: 8 }, [
    학습지('가분수 → 대분수 (과정 연습)', genG32U5ImproperToMixedProcess, { id: 'u5_main_improper_to_mixed_process' }),
  ]),
  차시('4차시 가분수 → 대분수 변환', { grid: 'practice', count: 15 }, [
    학습지('가분수 → 대분수 변환', genG32U5ImproperToMixed, { id: 'u5_main_improper_to_mixed' }),
  ]),
  차시('5차시 대분수 → 가분수 변환', { grid: 'practice', count: 15 }, [
    학습지('대분수 → 가분수', genG32U5MixedToImproper, { id: 'u5_main_mixed_to_improper' }),
  ]),
]);

export const meta = {
  id: GRADE_ID,
  short: '3-2',
  name: '3학년 2학기',
  units: {
    u1: { short: '1단원', name: '곱셈' },
    u3: { short: '2단원', name: '나눗셈' },
    u5: { short: '4단원', name: '분수' },
  },
};

export const entries = [...u1, ...u3, ...u5];
