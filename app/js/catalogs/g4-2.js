'use strict';

/**
 * 4학년 2학기 카탈로그
 *
 * 현재 구현 단원:
 *   1단원 분수의 덧셈과 뺄셈
 *   3단원 소수의 덧셈과 뺄셈
 */

import { defineUnit, 차시, 학습지, ext, sheetRef, unitRef } from '../catalog.js';
import { T, simpleCalc } from '../templates.js';

import {
  genG42U1AddLt1, genG42U1AddGe1, genG42U1Sub,
  genG42U11MinusFrac, genG42U1IntMinusFrac, genG42U1MixedSubFrac,
  genG42U1MixedAddNoCarry, genG42U1MixedAddCarry,
  genG42U1MixedSubNoBorrow, genG42U1IntMinusMixed, genG42U1MixedSubBorrow,
} from '../generators/g4-2/u1.js';
import {
  genG42U3DecimalAddTenths, genG42U3DecimalSubTenths,
  genG42U3DecimalAddHundredths, genG42U3DecimalSubHundredths,
  genG42U3DecimalSubHundredthsMinusTenths, genG42U3DecimalSubTenthsMinusHundredths,
  genG42U3IntMinusTenths, genG42U3IntMinusHundredths,
  genG42U3ThousandthsPlace, genG42U3DecimalRelation,
} from '../generators/g4-2/u3.js';

const GRADE_ID = 'g4-2';

/* ── 단원 정의 ── */

const FRAC_STAGE_4 = { controls: { fractionDifficulty: { stages: [1, 2] } } };

const u1 = defineUnit(GRADE_ID, 'u1', '분수의 덧셈과 뺄셈', [
  차시('1차시 (진분수)+(진분수), 합이 1 미만', { grid: 'practice', count: 15, ...FRAC_STAGE_4 }, [
    학습지('분모 같은 진분수의 덧셈 (합이 1 미만)', genG42U1AddLt1, {
      id: 'u1_main_add',
      prereqs: [unitRef('g3-2', 'u5')],
    }),
  ]),
  차시('2차시 (진분수)+(진분수), 합이 1 이상 (받아올림)', FRAC_STAGE_4, [
    학습지('분모 같은 진분수의 덧셈 (합이 1 이상)', simpleCalc(T.sameFracAddGe1Step), genG42U1AddGe1, {
      id: 'u1_main_add_ge1_simple',
      prereqs: [sheetRef('u1_main_add')],
    }),
    학습지('분모 같은 진분수의 덧셈 (합이 1 이상) 계산 과정', T.sameFracAddGe1Step, genG42U1AddGe1, {
      id: 'u1_main_add_ge1', layout: 'oneCol',
      prereqs: [sheetRef('u1_main_add')],
    }),
  ]),
  차시('3차시 (진분수)-(진분수)', { grid: 'practice', count: 15, ...FRAC_STAGE_4 }, [
    학습지('분모 같은 진분수의 뺄셈', genG42U1Sub, {
      id: 'u1_main_sub',
      prereqs: [sheetRef('u1_main_add')],
    }),
  ]),
  차시('4차시 1 − (진분수) (받아내림)', FRAC_STAGE_4, [
    학습지('1 − (진분수)', simpleCalc(T.oneMinusFracStep), genG42U11MinusFrac, {
      id: 'u1_main_one_minus_frac_simple',
      prereqs: [sheetRef('u1_main_sub')],
    }),
    학습지('1 − (진분수) 계산 과정', T.oneMinusFracStep, genG42U11MinusFrac, {
      id: 'u1_main_one_minus_frac', layout: 'oneCol',
      prereqs: [sheetRef('u1_main_sub')],
    }),
  ]),
  차시('5차시 (자연수) − (진분수) (받아내림)', FRAC_STAGE_4, [
    학습지('(자연수) − (진분수)', simpleCalc(T.intMinusFracStep), genG42U1IntMinusFrac, {
      id: 'u1_main_int_minus_frac_simple',
      prereqs: [sheetRef('u1_main_one_minus_frac')],
    }),
    학습지('(자연수) − (진분수) 계산 과정', T.intMinusFracStep, genG42U1IntMinusFrac, {
      id: 'u1_main_int_minus_frac', layout: 'oneCol',
      prereqs: [sheetRef('u1_main_one_minus_frac')],
    }),
  ]),
  차시('5~6차시 (대분수) − (진분수), 분모 같은', { grid: 'practice', count: 15, ...FRAC_STAGE_4 }, [
    학습지('(대분수) − (진분수), 분모 같은', genG42U1MixedSubFrac, {
      id: 'u1_main_mixed_sub_frac',
      prereqs: [sheetRef('u1_main_sub')],
    }),
  ]),
  차시('6차시 분모 같은 (대분수)+(대분수), 받아올림 없음', { grid: 'practice', count: 15, ...FRAC_STAGE_4 }, [
    학습지('대분수의 덧셈 (받아올림 없음)', genG42U1MixedAddNoCarry, {
      id: 'u1_main_mixed_add',
      prereqs: [sheetRef('u1_main_add')],
    }),
  ]),
  차시('7차시 분모 같은 (대분수)+(대분수), 받아올림 있음', FRAC_STAGE_4, [
    학습지('대분수의 덧셈 (받아올림 있음)', simpleCalc(T.sameMixedAddCarryStep), genG42U1MixedAddCarry, {
      id: 'u1_main_mixed_add_carry_simple',
      prereqs: [sheetRef('u1_main_mixed_add')],
    }),
    학습지('대분수의 덧셈 (받아올림 있음) 계산 과정', T.sameMixedAddCarryStep, genG42U1MixedAddCarry, {
      id: 'u1_main_mixed_add_carry', layout: 'oneCol',
      prereqs: [sheetRef('u1_main_mixed_add')],
    }),
  ]),
  차시('8차시 분모 같은 (대분수)-(대분수), 받아내림 없음', { grid: 'practice', count: 15, ...FRAC_STAGE_4 }, [
    학습지('대분수의 뺄셈 (받아내림 없음)', genG42U1MixedSubNoBorrow, {
      id: 'u1_main_mixed_sub',
      prereqs: [sheetRef('u1_main_sub')],
    }),
  ]),
  차시('9차시 (자연수) − (대분수) (받아내림)', FRAC_STAGE_4, [
    학습지('(자연수) − (대분수)', simpleCalc(T.intMinusMixedStep), genG42U1IntMinusMixed, {
      id: 'u1_main_int_minus_mixed_simple',
      prereqs: [sheetRef('u1_main_mixed_sub'), sheetRef('u1_main_int_minus_frac')],
    }),
    학습지('(자연수) − (대분수) 계산 과정', T.intMinusMixedStep, genG42U1IntMinusMixed, {
      id: 'u1_main_int_minus_mixed', layout: 'oneCol',
      prereqs: [sheetRef('u1_main_mixed_sub'), sheetRef('u1_main_int_minus_frac')],
    }),
  ]),
  차시('10차시 분모 같은 (대분수)-(대분수), 받아내림 있음', FRAC_STAGE_4, [
    학습지('대분수의 뺄셈 (받아내림 있음)', simpleCalc(T.sameMixedSubBorrowStep), genG42U1MixedSubBorrow, {
      id: 'u1_main_mixed_sub_borrow_simple',
      prereqs: [sheetRef('u1_main_int_minus_mixed')],
    }),
    학습지('대분수의 뺄셈 (받아내림 있음) 계산 과정', T.sameMixedSubBorrowStep, genG42U1MixedSubBorrow, {
      id: 'u1_main_mixed_sub_borrow', layout: 'oneCol',
      prereqs: [sheetRef('u1_main_int_minus_mixed')],
    }),
  ]),
]);

const u3 = defineUnit(GRADE_ID, 'u3', '소수의 덧셈과 뺄셈', [
  // [4수01-13] 소수 두·세 자리 수 — 차시명은 성취기준 기준(교과서 차시명 미확인)
  차시('소수 세 자리 수와 소수 사이의 관계', { grid: 'practice', count: 15 }, [
    학습지('소수 세 자리 수 알기', genG42U3ThousandthsPlace, { id: 'u3_main_thousandths_place' }),
    학습지('소수 사이의 관계 (10배, 100배, 1/10, 1/100)', genG42U3DecimalRelation, { id: 'u3_main_decimal_relation' }),
  ]),
  차시('1차시 소수 한 자리 수의 덧셈과 뺄셈', { grid: 'practice', count: 15 }, [
    학습지('소수 한 자리 수의 덧셈', genG42U3DecimalAddTenths, {
      id: 'u3_main_decimal_add_tenths',
      prereqs: [unitRef('g3-1', 'u6')],
    }),
    학습지('소수 한 자리 수의 뺄셈', genG42U3DecimalSubTenths, {
      id: 'u3_main_decimal_sub_tenths',
      prereqs: [unitRef('g3-1', 'u6')],
    }),
  ]),
  차시('2차시 소수 두 자리 수의 덧셈과 뺄셈', { grid: 'practice', count: 15 }, [
    학습지('소수 두 자리 수의 덧셈', genG42U3DecimalAddHundredths, {
      id: 'u3_main_decimal_add_hundredths',
      prereqs: [unitRef('g3-1', 'u6')],
    }),
    학습지('소수 두 자리 수의 뺄셈', genG42U3DecimalSubHundredths, {
      id: 'u3_main_decimal_sub_hundredths',
      prereqs: [unitRef('g3-1', 'u6')],
    }),
  ]),
  차시('3차시 자릿수가 다른 소수의 뺄셈', { grid: 'practice', count: 15 }, [
    학습지('소수 두 자리 수 − 소수 한 자리 수', genG42U3DecimalSubHundredthsMinusTenths, {
      id: 'u3_main_decimal_sub_hundredths_tenths',
      prereqs: [sheetRef('u3_main_decimal_sub_hundredths')],
    }),
    학습지('소수 한 자리 수 − 소수 두 자리 수', genG42U3DecimalSubTenthsMinusHundredths, {
      id: 'u3_main_decimal_sub_tenths_hundredths',
      prereqs: [sheetRef('u3_main_decimal_sub_hundredths')],
    }),
    학습지('자연수 − 소수 한 자리 수', genG42U3IntMinusTenths, {
      id: 'u3_main_int_minus_tenths',
      prereqs: [sheetRef('u3_main_decimal_sub_tenths')],
    }),
    학습지('자연수 − 소수 두 자리 수', genG42U3IntMinusHundredths, {
      id: 'u3_main_int_minus_hundredths',
      prereqs: [sheetRef('u3_main_decimal_sub_hundredths')],
    }),
  ]),
]);

/* ── 학기 메타 ── */

export const meta = {
  id: GRADE_ID,
  short: '4-2',
  name: '4학년 2학기',
  units: {
    u1: { short: '1단원', name: '분수의 덧셈과 뺄셈' },
    u3: { short: '3단원', name: '소수의 덧셈과 뺄셈' },
  },
};

export const entries = [...u1, ...u3];

/* ── PDF 매핑 (없음) ── */

export const pdfMap = {};
export const pdfGenerators = {};
