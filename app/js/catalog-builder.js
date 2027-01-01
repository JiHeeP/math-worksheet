'use strict';

/**
 * 카탈로그 빌더 DSL
 *
 * 학기별 카탈로그(`./catalogs/g{학년}-{학기}.js`)가 사용하는 순수 빌더 함수와
 * 참조 헬퍼를 정의합니다.
 *
 * 이 파일은 어떤 학기 카탈로그도 import 하지 않으므로,
 * `catalog-builder.js ← catalogs/g*.js ← catalog.js` 단방향 의존성(순환 없음)을 유지합니다.
 */

import { bindTemplate } from './templates.js';

let _idCounter = 0;
function autoId(prefix, label) {
  _idCounter++;
  const slug = label.replace(/[^가-힣a-zA-Z0-9]/g, '_').replace(/_+/g, '_').slice(0, 30);
  return `${prefix}_${_idCounter}_${slug}`;
}

/**
 * 선수학습 그룹
 */
export function 선수학습(defaults, items) {
  return { section: '선수학습', lessonRef: '선수학습', defaults, items };
}

/**
 * 선수학습 진단지 그룹
 *
 * 같은 단원 안의 선수학습 학습지를 source로 자동 연결한다.
 */
export function 진단지(overrides = {}) {
  const { label = '선수학습 진단지', ...opts } = overrides;
  return {
    section: '진단지',
    lessonRef: '선수학습 진단',
    defaults: { kind: 'diagnostic', grid: 'diagnostic', count: 0, defaultFontScale: 0.8 },
    items: [
      학습지(label, null, {
        ...opts,
        kind: 'diagnostic',
        diagnosticFrom: '선수학습',
      }),
    ],
  };
}

/**
 * 수준 진단지 그룹 (2026-11-19)
 *
 * 같은 단원에서 `level` 이 지정된 학습지를 모아 수준별 블록(4문항씩)으로 만든다.
 *   level 0 = 선수학습 · 1 = 기초 · 2 = 표준
 * 정답 보기를 켜면 판정표(통과 기준·미통과 시 학습지)와 번호별 기록표가 함께 나온다.
 */
export function 수준진단지(overrides = {}) {
  const { label = '수준 진단지', ...opts } = overrides;
  return {
    section: '진단지',
    lessonRef: '수준 진단',
    defaults: { kind: 'diagnostic', grid: 'diagnostic', count: 0, defaultFontScale: 0.8 },
    items: [
      학습지(label, null, {
        ...opts,
        kind: 'diagnostic',
        diagnosticFrom: 'level',
      }),
    ],
  };
}

/**
 * 차시(본단원) 그룹
 */
export function 차시(lessonRef, ...args) {
  const defaults = (typeof args[0] === 'object' && !Array.isArray(args[0])) ? args.shift() : {};
  return { section: '본단원', lessonRef, defaults, items: args[0] };
}

/* ── 선수학습 참조 헬퍼 ── */

/**
 * 외부(다른 학기/단원) 학습지 — 클릭 동작 없이 라벨만 표시
 * 예: ext('[4-2] 분수의 덧셈과 뺄셈')
 */
export function ext(label) { return { kind: 'ext', label }; }

/**
 * 단원 참조 — 클릭 시 해당 단원의 첫 학습지로 이동
 *   unitRef('u4')          → 현재(호출 학기) 단원 u4
 *   unitRef('g4-2', 'u1')  → 4-2 학기의 u1 단원 (학기 간 참조)
 */
export function unitRef(gradeOrId, maybeId) {
  if (maybeId === undefined) return { kind: 'unit', id: gradeOrId };
  return { kind: 'unit', grade: gradeOrId, id: maybeId };
}

/**
 * 특정 학습지 참조 — 클릭 시 그 학습지로 이동
 *   sheetRef('u5_main_add')           → 현재 학기 학습지
 *   sheetRef('g4-2', 'u1_main_add')   → 4-2 학기의 학습지 (학기 간 참조)
 */
export function sheetRef(gradeOrId, maybeId) {
  if (maybeId === undefined) return { kind: 'sheet', id: gradeOrId };
  return { kind: 'sheet', grade: gradeOrId, id: maybeId };
}

/**
 * 개별 학습지 정의
 */
export function 학습지(label, templateOrGen, genOrOverrides, overrides) {
  let template = null;
  let generator;
  let opts = {};

  if (typeof templateOrGen === 'function') {
    generator = templateOrGen;
    opts = genOrOverrides || {};
  } else if (templateOrGen && typeof templateOrGen === 'object' && templateOrGen.render) {
    template = templateOrGen;
    generator = genOrOverrides;
    opts = overrides || {};
  } else {
    generator = templateOrGen;
    opts = genOrOverrides || {};
  }

  return { label, template, generator, overrides: opts };
}

/**
 * 앞 학기 본단원 학습지를 [선수학습] 으로 복제 (2026-11-20)
 *
 * 문항 생성기·배치·문항 수·조절은 원본 그대로 쓰고, 출처(from)와 원본 연결(source)을 자동으로 붙인다.
 * 원본이 세로셈 격자(pdfMap)면 그 연결도 따라온다. 이름을 바꾸려면 overrides.label.
 *
 * @param {object} sourceGrade   - 원본 학기 카탈로그 모듈 ({ meta, entries, pdfMap })
 * @param {string} sourceLocalId - 원본 학습지 ID (학기 prefix 없이)
 * @param {string} localId       - 이 단원에서 쓸 ID (학기 prefix 없이)
 */
export function 선수복제(sourceGrade, sourceLocalId, localId, overrides = {}) {
  const sourceGradeId = sourceGrade.meta.id;
  const sourceId = `${sourceGradeId}_${sourceLocalId}`;
  const entry = sourceGrade.entries.find((candidate) => candidate.id === sourceId);
  if (!entry) throw new Error(`선수복제: 원본 학습지를 찾을 수 없음 (${sourceId})`);
  const { label = entry.label, ...rest } = overrides;
  const inherited = { kind: entry.kind, grid: entry.grid, count: entry.count };
  ['defaultFontScale', 'controls', 'layout', 'diagnosticGenerator'].forEach((key) => {
    if (entry[key]) inherited[key] = entry[key];
  });
  return {
    label,
    template: null,
    generator: entry.generator,
    overrides: {
      ...inherited,
      id: localId,
      from: sourceGradeId,
      source: sheetRef(sourceGradeId, sourceLocalId),
      ...rest,
    },
  };
}

/**
 * 단원 정의 → 카탈로그 항목 배열로 변환
 *
 * @param {string} gradeId  - 'g5-1' 형식의 학기 식별자
 * @param {string} unitId   - 'u1' 형식의 단원 식별자 (학기 안에서만 유일)
 * @param {string} unitName - 단원 이름
 * @param {Array}  groups   - [선수학습(...), 차시(...), ...]
 */
export function defineUnit(gradeId, unitId, unitName, groups) {
  const idPrefix = `${gradeId}_`;
  const entries = [];

  for (const group of groups) {
    const { section, lessonRef, defaults = {}, items } = group;

    for (const item of items) {
      const { label, template, generator, overrides } = item;

      const templateDefaults = template ? { grid: template.grid, count: template.count } : {};

      const grid = overrides.grid || defaults.grid || templateDefaults.grid || 'standard';
      const count = overrides.count || defaults.count || templateDefaults.count || 20;
      const kind = overrides.kind || defaults.kind || 'html';

      const boundGenerator = bindTemplate(template, generator);

      const localId = overrides.id || autoId(unitId, label);
      const id = `${idPrefix}${localId}`;
      const prereqs = overrides.prereqs || null;
      const from = overrides.from || (defaults && defaults.from) || null;
      const defaultFontScale = overrides.defaultFontScale || defaults.defaultFontScale || templateDefaults.defaultFontScale || null;
      const diagnosticFrom = overrides.diagnosticFrom || defaults.diagnosticFrom || null;
      const sourceIds = overrides.sourceIds || defaults.sourceIds || null;
      const controls = overrides.controls || defaults.controls || null;
      const layout = overrides.layout || defaults.layout || null;
      const source = overrides.source || null;
      const level = (overrides.level ?? defaults.level ?? null);
      const diagnosticGenerator = overrides.diagnosticGenerator || null;

      entries.push({
        id,
        grade: gradeId,
        unit: unitId,
        section,
        label,
        lessonRef,
        kind,
        grid,
        count,
        generator: boundGenerator,
        prereqs,
        from,
        defaultFontScale,
        diagnosticFrom,
        sourceIds,
        controls,
        layout,
        source,
        level,
        diagnosticGenerator,
      });
    }
  }

  for (const entry of entries) {
    if (entry.kind !== 'diagnostic' || entry.diagnosticFrom !== 'level' || entry.sourceIds) continue;
    const sources = entries
      .filter((candidate) => (
        candidate.unit === entry.unit &&
        candidate.kind !== 'diagnostic' &&
        candidate.level !== null && candidate.level !== undefined
      ))
      .map((candidate, order) => ({ candidate, order }))
      .sort((a, b) => (a.candidate.level - b.candidate.level) || (a.order - b.order))
      .map(({ candidate }) => candidate);
    entry.sourceIds = sources.map((source) => source.id);
    entry.count = entry.sourceIds.length * 4;
  }

  for (const entry of entries) {
    if (entry.kind !== 'diagnostic' || !entry.diagnosticFrom || entry.sourceIds) continue;
    const sources = entries.filter((candidate) => (
      candidate.unit === entry.unit &&
      candidate.section === entry.diagnosticFrom &&
      candidate.id !== entry.id
    ));
    entry.sourceIds = sources.map((source) => source.id);
    entry.count = entry.sourceIds.length * 4;
  }

  return entries;
}
