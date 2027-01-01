'use strict';

/**
 * DOM 오프스크린 측정 및 자동 문항 수 피팅 엔진
 *
 * layout.js 가 정적 치수 기반으로 그리드 후보를 계산한다면,
 * 이 모듈은 실제 브라우저 렌더링 결과를 오프스크린 호스트에서 실측하여
 * A4 한 장에 넘치지 않고 쪽마다 일정한 문항 수가 들어가도록 보정합니다.
 */

import { createSheet, getWorksheetLimit } from './renderers.js';
import { getHtmlLayoutConfig, getCountMultiple } from './layout.js';

const FIT_TRIALS = 4;
const PAGE_RETRIES = 6;
const DIAGNOSTIC_ROWS_PER_COLUMN = 6;

const fitCountCache = new Map();

function getFitCacheKey(item, fontScale, generatorContext = {}) {
  let contextKey = '';
  if (Array.isArray(generatorContext.gugudanDans) && generatorContext.gugudanDans.length) {
    contextKey = `@dan-${generatorContext.gugudanDans.join('-')}`;
  } else if (generatorContext.numberStage !== undefined) {
    contextKey = `@nstage-${generatorContext.numberStage}`;
  } else if (generatorContext.fractionStage !== undefined) {
    contextKey = `@fstage-${generatorContext.fractionStage}`;
  }
  return `${item.id}@${fontScale.toFixed(2)}${contextKey}`;
}

function getMeasureHost() {
  let host = document.getElementById('fitMeasureHost');
  if (host) return host;

  host = document.createElement('div');
  host.id = 'fitMeasureHost';
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'absolute';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = 'var(--paper-width)';
  host.style.pointerEvents = 'none';
  host.style.visibility = 'hidden';
  document.body.appendChild(host);
  return host;
}

function prepareMeasureHost(fontScale) {
  const host = getMeasureHost();
  host.style.setProperty('--font-scale', fontScale);
  host.style.setProperty('--pdf-scale', fontScale);
  return host;
}

function hasWrappedHorizontalProblem(sheet) {
  return Array.from(sheet.querySelectorAll('.horiz-box')).some((box) => {
    const rect = box.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;

    const style = getComputedStyle(box);
    const fontSize = parseFloat(style.fontSize) || 16;
    const childHeights = Array.from(box.children)
      .map((child) => child.getBoundingClientRect().height)
      .filter(Boolean);
    const tallestChild = Math.max(0, ...childHeights);
    const oneLineLimit = Math.max(fontSize * 1.55, fontSize + 12, tallestChild + 3);
    const widthOverflow = box.scrollWidth > box.clientWidth + 1;
    return widthOverflow || rect.height > oneLineLimit;
  });
}

function hasProblemContentOverflow(sheet) {
  return Array.from(sheet.querySelectorAll('.problem-item')).some((item) => {
    const itemRect = item.getBoundingClientRect();
    const content = Array.from(item.children).filter((child) => !child.classList.contains('problem-num'));

    return content.some((child) => {
      const rect = child.getBoundingClientRect();
      const isDecimalGrid = child.matches('.decimal-vertical-grid, .decimal-longdiv-grid, .decimal-natural-step');
      // 글자 크기 1.2배처럼 소수 픽셀이 생기면 scroll/client 높이가 반올림 때문에 2px 까지 어긋난다.
      const scrollOverflow = !isDecimalGrid && (child.scrollWidth > child.clientWidth + 2 || child.scrollHeight > child.clientHeight + 2);
      const outsideItem = (
        rect.left < itemRect.left - 1 ||
        rect.right > itemRect.right + 1 ||
        rect.top < itemRect.top - 1 ||
        rect.bottom > itemRect.bottom + 1
      );
      return scrollOverflow || outsideItem;
    });
  });
}

export function sheetFits(sheet) {
  const grid = sheet.querySelector('.problem-grid');
  const items = Array.from(sheet.querySelectorAll('.problem-item'));
  const sheetOverflow = sheet.scrollHeight > sheet.clientHeight + 1 || sheet.scrollWidth > sheet.clientWidth + 1;
  const gridOverflow = grid && (grid.scrollHeight > grid.clientHeight + 1 || grid.scrollWidth > grid.clientWidth + 1);
  const sheetRect = sheet.getBoundingClientRect();
  const itemOverflow = items.some((item) => (
    item.scrollHeight > item.clientHeight + 1 ||
    item.scrollWidth > item.clientWidth + 1 ||
    item.getBoundingClientRect().bottom > sheetRect.bottom + 1 ||
    item.getBoundingClientRect().right > sheetRect.right + 1
  ));

  return (
    !sheetOverflow &&
    !gridOverflow &&
    !itemOverflow &&
    !hasWrappedHorizontalProblem(sheet) &&
    !hasProblemContentOverflow(sheet)
  );
}

function getColumnAttempts(item, count, fontScale = 1) {
  if (item.kind !== 'html') return [null];

  const config = getHtmlLayoutConfig(item, fontScale);
  if (!config) return [null];

  const attempts = [null];
  for (let maxCols = config.maxCols - 1; maxCols >= 1; maxCols--) {
    if (count > maxCols * config.maxRows) continue;
    attempts.push({ maxCols });
  }
  return attempts;
}

export function roundToCountMultiple(item, count) {
  const multiple = getCountMultiple(item);
  if (multiple <= 1 || count < multiple) return count;
  return count - (count % multiple);
}

function tryCreateAtCount(item, count, fontScale, generatorContext, retries = 1) {
  const host = prepareMeasureHost(fontScale);
  for (let attempt = 0; attempt < retries; attempt++) {
    for (const options of getColumnAttempts(item, count, fontScale)) {
      const sheet = createSheet(item, count, fontScale, {
        ...(options || {}),
        generatorContext,
      });
      host.appendChild(sheet);
      if (sheetFits(sheet)) return sheet;
      sheet.remove();
    }
  }
  return null;
}

function createFittedSheet(item, desiredCount, fontScale, generatorContext = {}) {
  const hardLimit = getWorksheetLimit(item, fontScale);
  const start = Math.min(hardLimit, Math.max(1, desiredCount || hardLimit));
  const multiple = getCountMultiple(item);

  for (let count = start; count >= 1; count--) {
    if (multiple > 1 && count >= multiple && count % multiple !== 0) continue;
    const sheet = tryCreateAtCount(item, count, fontScale, generatorContext, 1);
    if (sheet) return { sheet, count };
  }

  const host = prepareMeasureHost(fontScale);
  const fallback = createSheet(item, 1, fontScale, { generatorContext });
  host.appendChild(fallback);
  return { sheet: fallback, count: 1 };
}

/**
 * 기준 문항 수: 여러 번 재서 가장 작은 값 (FIT_TRIALS) → 학습지·글자 크기·난이도별로 캐시
 */
export function getSafeWorksheetLimit(item, fontScale, generatorContext = {}) {
  if (item.kind === 'diagnostic') return getWorksheetLimit(item);

  const key = getFitCacheKey(item, fontScale, generatorContext);
  if (fitCountCache.has(key)) return fitCountCache.get(key);

  let count = getWorksheetLimit(item, fontScale);
  for (let trial = 0; trial < FIT_TRIALS; trial++) {
    const fitted = createFittedSheet(item, count, fontScale, generatorContext);
    fitted.sheet.remove();
    count = fitted.count;
    if (count <= 1) break;
  }
  count = roundToCountMultiple(item, count);
  fitCountCache.set(key, count);
  return count;
}

/**
 * 요청한 쪽수만큼 시트를 생성하고, 모든 쪽이 동일한 문항 수가 되도록 맞춘다.
 * 반환: { sheets: HTMLElement[], fittedCount: number }
 */
export function generateFittedPages(item, { pageCount, customCount, fontScale, generatorContext }) {
  const maxCount = getSafeWorksheetLimit(item, fontScale, generatorContext);
  const hasCustomCount = customCount > 0;
  const desiredCount = roundToCountMultiple(
    item,
    hasCustomCount ? Math.min(getWorksheetLimit(item, fontScale), customCount) : maxCount,
  );

  const pages = [];
  for (let i = 0; i < pageCount; i++) {
    const sheet = tryCreateAtCount(item, desiredCount, fontScale, generatorContext, PAGE_RETRIES);
    if (sheet) pages.push({ sheet, count: desiredCount });
    else pages.push(createFittedSheet(item, Math.max(1, desiredCount - 1), fontScale, generatorContext));
  }

  // 쪽마다 문항 수가 같도록: 더 많은 쪽은 가장 작은 수로 다시 만든다.
  const fittedCount = Math.min(...pages.map((p) => p.count));
  pages.forEach((page, index) => {
    if (page.count === fittedCount) return;
    const redo = tryCreateAtCount(item, fittedCount, fontScale, generatorContext, PAGE_RETRIES);
    if (!redo) return;
    page.sheet.remove();
    pages[index] = { sheet: redo, count: fittedCount };
  });

  return {
    sheets: pages.map((page) => page.sheet),
    fittedCount,
  };
}

/**
 * 진단지: 2열로 넘치는 블록(대분수 답·통분·개념 문제 등)은 1열 4줄로 바꾼다.
 * 선수학습 진단지는 한 단이 6칸 고정이라, 그 블록이 2칸을 쓰게 한다 (단에 빈 칸이 있을 때만).
 */
export function fitDiagnosticBlocks(sheet) {
  if (!sheet.classList.contains('diagnostic-sheet')) return;
  const isLevel = sheet.classList.contains('level-diagnostic-sheet');
  sheet.querySelectorAll('.diagnostic-column').forEach((column) => {
    let usedRows = column.querySelectorAll('.diagnostic-block').length;
    column.querySelectorAll('.diagnostic-problems').forEach((grid) => {
      const overflow = Array.from(grid.querySelectorAll('.diagnostic-problem')).some((p) => (
        p.scrollWidth > p.clientWidth + 1
      ));
      if (!overflow) return;
      if (isLevel) { grid.classList.add('single-col'); return; }
      if (usedRows >= DIAGNOSTIC_ROWS_PER_COLUMN) return;
      grid.classList.add('single-col');
      grid.closest('.diagnostic-block').classList.add('diagnostic-block-tall');
      usedRows++;
    });
  });
}
