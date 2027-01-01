'use strict';

/**
 * 시트 렌더러 통합 진입점 (파사드)
 *
 * - `./renderers/sheet.js`         : 일반 시트 조립, 문항 렌더, 한도 계산
 * - `./renderers/diagnostic.js`    : 선수학습 진단지, 수준 진단지, 교사용 판정표
 * - `./renderers/vertical-grid.js` : 자연수 PDF 격자, 소수 세로셈/나눗셈 격자
 */

export { renderItem, getWorksheetLimit, createSheet } from './renderers/sheet.js';
export { LEVEL_NAMES, DIAGNOSTIC_PASS_COUNT, createDiagnosticSheets } from './renderers/diagnostic.js';
