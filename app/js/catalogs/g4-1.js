'use strict';

/**
 * 4학년 1학기 카탈로그
 *
 * 현재 구현 단원:
 *   1단원 큰 수
 *   3단원 곱셈과 나눗셈 — 세 자리 × 몇십·두 자리, 몇십·몇십몇으로 나누기, 세 자리 ÷ 두 자리, 어림셈
 */

import { defineUnit, 차시, 학습지 } from '../catalog-builder.js';
import { T } from '../templates.js';

import {
  genG41U1TenThousands, genG41U1PlaceValue, genG41U1CompareBig,
} from '../generators/g4-1/u1.js';

import {
  genMul3d2dGrid, genDiv3d2dGrid, genDiv2dHoriz,
} from '../generators/common/arithmetic.js';

import {
  genG41U3Mul3dTens, genG41U3DivByTens, genG41U3DivBy2dQuot1,
  genG41U3MulEstimate, genG41U3DivEstimate,
} from '../generators/g4-1/u3.js';

const GRADE_ID = 'g4-1';

const u1 = defineUnit(GRADE_ID, 'u1', '큰 수', [
  차시('1차시 만 이상의 수', { grid: 'concept', count: 8 }, [
    학습지('만 단위 수 쓰기', genG41U1TenThousands, { id: 'u1_main_ten_thousands' }),
    학습지('큰 수의 자릿값', genG41U1PlaceValue, { id: 'u1_main_place_value' }),
  ]),
  차시('2차시 큰 수의 크기 비교', { grid: 'standard', count: 20 }, [
    학습지('큰 수 크기 비교', genG41U1CompareBig, { id: 'u1_main_compare_big' }),
  ]),
]);

const u3 = defineUnit(GRADE_ID, 'u3', '곱셈과 나눗셈', [
  차시('(세 자리 수) × (몇십)', { grid: 'standard', count: 15, layout: 'pdfMul3dTens' }, [
    학습지('(세 자리 수) × (몇십) (세로셈)', T.pdfMulShort, genG41U3Mul3dTens, { id: 'u3_main_mul_3d_tens' }),
  ]),
  차시('1차시 세 자리 × 두 자리 (세로셈)', { grid: 'standard', count: 12, layout: 'pdfMul3d2d' }, [
    학습지('세 자리 × 두 자리 (세로셈)', T.pdfMulLong, genMul3d2dGrid, { id: 'u3_main_mul_3d2d' }),
  ]),
  차시('2차시 세 자리 ÷ 두 자리 (세로셈)', { grid: 'divgrid', count: 9, layout: 'pdfDiv3d2d' }, [
    학습지('세 자리 ÷ 두 자리 (세로셈)', T.pdfDiv, genDiv3d2dGrid, { id: 'u3_main_div_3d2d' }),
  ]),
  차시('몇십으로 나누기, 몇십몇으로 나누기 (몫 한 자리)', { grid: 'divgrid', count: 9 }, [
    학습지('몇십으로 나누기 (몫 한 자리)', T.pdfDiv, genG41U3DivByTens, { id: 'u3_main_div_by_tens', layout: { preset: 'pdfDiv3d2d', countMultiple: 2 } }),
    학습지('몇십몇으로 나누기 (몫 한 자리)', T.pdfDiv, genG41U3DivBy2dQuot1, { id: 'u3_main_div_by_2d_q1', layout: { preset: 'pdfDiv3d2d', countMultiple: 2 } }),
  ]),
  차시('곱셈과 나눗셈 어림셈', { grid: 'practice', count: 12 }, [
    학습지('곱셈 어림셈 (몇백 × 몇십)', genG41U3MulEstimate, { id: 'u3_main_mul_estimate', grid: 'concept', count: 10 }),
    학습지('나눗셈 어림셈 (몇백 ÷ 몇십)', genG41U3DivEstimate, { id: 'u3_main_div_estimate' }),
  ]),
  차시('3차시 두 자리 수로 나누는 가로셈 (몫·나머지)', { grid: 'standard', count: 20 }, [
    학습지('두 자리 수로 나누는 가로셈', T.horizontal, genDiv2dHoriz, { id: 'u3_main_div_2d_horiz' }),
  ]),
]);

export const meta = {
  id: GRADE_ID,
  short: '4-1',
  name: '4학년 1학기',
  units: {
    u1: { short: '1단원', name: '큰 수' },
    u3: { short: '3단원', name: '곱셈과 나눗셈' },
  },
};

export const entries = [...u1, ...u3];
