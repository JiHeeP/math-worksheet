'use strict';

/**
 * 카탈로그 통합 레지스트리 및 조회 진입점
 *
 * 빌더 함수(defineUnit, 선수학습, 차시, 학습지 등)는 `./catalog-builder.js` 에 정의되어 있으며,
 * 이 파일은 학기별 카탈로그(`./catalogs/g{학년}-{학기}.js`)들을 통합해 앱 전반에서 사용할
 * 카탈로그·메타·조회 헬퍼를 제공합니다.
 *
 * 새 학기 추가 절차:
 *   1. app/js/generators/g{학년}-{학기}/uN.js 작성
 *   2. app/js/catalogs/g{학년}-{학기}.js 작성 (catalog-builder.js import)
 *   3. 이 파일 하단 GRADES 배열에 import + 등록
 */

export {
  선수학습, 진단지, 수준진단지, 차시,
  ext, unitRef, sheetRef,
  학습지, 선수복제, defineUnit,
} from './catalog-builder.js';

/* ── 학기 카탈로그 통합 ── */

import * as g1_1 from './catalogs/g1-1.js';
import * as g1_2 from './catalogs/g1-2.js';
import * as g2_1 from './catalogs/g2-1.js';
import * as g2_2 from './catalogs/g2-2.js';
import * as g3_1 from './catalogs/g3-1.js';
import * as g3_2 from './catalogs/g3-2.js';
import * as g4_1 from './catalogs/g4-1.js';
import * as g4_2 from './catalogs/g4-2.js';
import * as g5_1 from './catalogs/g5-1.js';
import * as g5_2 from './catalogs/g5-2.js';
import * as g6_1 from './catalogs/g6-1.js';
import * as g6_2 from './catalogs/g6-2.js';

const GRADES = [g1_1, g1_2, g2_1, g2_2, g3_1, g3_2, g4_1, g4_2, g5_1, g5_2, g6_1, g6_2];

/** 모든 학기의 학습지를 한 배열로 모음 */
export const WORKSHEET_CATALOG = GRADES.flatMap((g) => g.entries);

/** id → 학습지 객체 (앱 전반에서 학습지 검색에 사용) */
export const catalogMap = Object.fromEntries(WORKSHEET_CATALOG.map((item) => [item.id, item]));

/** 학기 메타 (gradeId → { name, units, ... }) */
export const GRADE_META = Object.fromEntries(GRADES.map((g) => [g.meta.id, g.meta]));

/** 모든 학기에서 첫 번째에 해당하는 학기 id (앱 초기 렌더용) */
export const DEFAULT_GRADE_ID = GRADES[0].meta.id;

/* ── 조회 헬퍼 함수 ── */

export function getGradeMeta(gradeId) {
  return GRADE_META[gradeId];
}

export function formatGradeShort(gradeId) {
  const meta = getGradeMeta(gradeId);
  if (meta) return meta.short;
  const match = /^g(\d-\d)$/.exec(gradeId);
  return match ? match[1] : gradeId;
}

export function getUnitMeta(gradeId, unitId) {
  const grade = GRADE_META[gradeId];
  return grade ? grade.units[unitId] : undefined;
}

export function getUnitsOfGrade(gradeId) {
  const grade = GRADE_META[gradeId];
  return grade ? grade.units : {};
}

export function getWorksheetsByUnit(gradeId, unitId) {
  return WORKSHEET_CATALOG.filter((item) => item.grade === gradeId && item.unit === unitId);
}

export function buildSheetTitle(item) {
  const unitMeta = getUnitMeta(item.grade, item.unit);
  const gradeMeta = getGradeMeta(item.grade);
  const unitLabel = unitMeta ? unitMeta.short : item.unit;
  const gradeLabel = gradeMeta ? gradeMeta.short : item.grade;
  return {
    main: `[${gradeLabel}] ${unitLabel} [${item.section}] ${item.label}`,
    sub: item.lessonRef,
  };
}

/**
 * 선수학습 참조 → { label, action } 형태로 정규화
 *
 * action:
 *   null                    → 외부(다른 학기). 표시만, 클릭 불가
 *   { grade, unit }         → 단원으로 이동
 *   { grade, unit, sheet }  → 특정 학습지로 이동
 */
export function resolvePrereq(prereq, currentGradeId) {
  if (!prereq) return { label: '?', action: null };
  if (prereq.kind === 'ext') {
    return { label: prereq.label, action: null };
  }
  if (prereq.kind === 'unit') {
    const grade = prereq.grade || currentGradeId;
    const unitMeta = getUnitMeta(grade, prereq.id);
    const gradeMeta = getGradeMeta(grade);
    if (!unitMeta || !gradeMeta) return { label: `[?] ${prereq.id}`, action: null };
    return {
      label: `[${gradeMeta.short}] ${unitMeta.name}`,
      action: { grade, unit: prereq.id },
    };
  }
  if (prereq.kind === 'sheet') {
    const grade = prereq.grade || currentGradeId;
    const fullId = `${grade}_${prereq.id}`;
    const item = catalogMap[fullId];
    const gradeMeta = getGradeMeta(grade);
    if (!item || !gradeMeta) return { label: `[?] ${prereq.id}`, action: null };
    return {
      label: `[${gradeMeta.short}] ${item.label}`,
      action: { grade, unit: item.unit, sheet: fullId },
    };
  }
  return { label: '?', action: null };
}
