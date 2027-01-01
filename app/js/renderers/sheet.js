'use strict';

/**
 * 일반 학습지 시트 조립 렌더러 (단일 파이프라인)
 */

import { resetSheetContext, generateWithUnique } from '../sheet-context.js';
import { resolveGridLayout, applyGridLayout, getHtmlLayoutConfig } from '../layout.js';
import { buildSheetTitle } from '../catalog.js';
import {
  renderDecimalVertical, renderDecimalNaturalStep, renderDecimalLongDiv,
  renderPdfProblemByType,
} from './vertical-grid.js';

export function renderItem(problem, idx) {
  const num = `<div class="problem-num">${idx}</div>`;

  if (problem.kind === 'vertical') {
    return `<div class="problem-item">${num}
      <div class="calc-wrapper"><div class="calc-box">
        <div class="row">${problem.num1}</div>
        <div class="operator-row"><span>${problem.op}</span><span>${problem.num2}</span></div>
        <div class="calc-ans">${problem.ans}</div>
      </div></div>
    </div>`;
  }

  if (problem.kind === 'longdiv') {
    const remStr = problem.rem > 0 ? ` \u2026 ${problem.rem}` : '';
    return `<div class="problem-item">${num}
      <table class="ldiv-table">
        <tr>
          <td></td>
          <td><div class="ldiv-q-box"><span data-ans="${problem.quot}${remStr}">${problem.quot}${remStr}</span></div></td>
        </tr>
        <tr>
          <td class="ldiv-dvsr-td">${problem.dvsr}</td>
          <td class="ldiv-dvnd-td">${problem.dvnd}</td>
        </tr>
      </table>
    </div>`;
  }

  if (problem.kind === 'pdfGrid') {
    return renderPdfProblemByType(problem.pdfType, problem, idx);
  }

  if (problem.kind === 'decimalVertical') {
    return renderDecimalVertical(problem, idx);
  }

  if (problem.kind === 'decimalNaturalStep') {
    return renderDecimalNaturalStep(problem, idx);
  }

  if (problem.kind === 'decimalLongDiv') {
    return renderDecimalLongDiv(problem, idx);
  }

  const layoutClass = problem.layout || 'horiz-box';
  const itemClass = problem.itemClass ? ` ${problem.itemClass}` : '';
  return `<div class="problem-item${itemClass}">${num}<div class="${layoutClass}">${problem.html}</div></div>`;
}

export function getWorksheetLimit(item, fontScale = 1) {
  if (item.kind === 'diagnostic') return (item.sourceIds || []).length * 4;
  const cfg = getHtmlLayoutConfig(item, fontScale);
  return cfg ? cfg.maxCols * cfg.maxRows : 40;
}

function withLayoutOverrides(config, options) {
  if (!options || !options.maxCols) return config;
  const maxCols = Math.max(1, Math.min(config.maxCols, options.maxCols));
  return {
    ...config,
    maxCols,
    minCols: Math.min(config.minCols || 1, maxCols),
  };
}

function formatSheetContext(generatorContext = {}) {
  const dans = Array.isArray(generatorContext.gugudanDans)
    ? generatorContext.gugudanDans.filter((value) => Number.isInteger(value) && value >= 2 && value <= 9)
    : [];
  if (!dans.length) return '';
  return `선택 단: ${dans.map((dan) => `${dan}단`).join(', ')}`;
}

function appendSheetTitle(sheet, item, options = {}) {
  const titleWrap = document.createElement('div');
  titleWrap.className = 'sheet-title';
  const title = buildSheetTitle(item);
  const main = document.createElement('div');
  main.className = 'sheet-title-main';
  main.textContent = title.main;
  titleWrap.appendChild(main);

  const contextText = formatSheetContext(options.generatorContext);
  if (contextText) {
    const detail = document.createElement('div');
    detail.className = 'sheet-title-detail';
    detail.textContent = contextText;
    titleWrap.appendChild(detail);
  }

  sheet.appendChild(titleWrap);
}

export function createSheet(item, countOverride, fontScale = 1, options = {}) {
  resetSheetContext();

  const count = countOverride || item.count;
  const layoutCfg = withLayoutOverrides(getHtmlLayoutConfig(item, fontScale) || {
    minCols: 1, maxCols: 4, maxRows: 10, targetCellAspect: 1,
    minCellWidth: 44, minCellHeight: 28, baseGap: [12, 8],
  }, options);
  const layout = resolveGridLayout(layoutCfg, count, fontScale);
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  appendSheetTitle(sheet, item, options);

  const grid = document.createElement('div');
  grid.className = `problem-grid ${item.grid}`;
  applyGridLayout(grid, layout);

  const generatorContext = options.generatorContext || {};
  for (let i = 1; i <= count; i++) {
    const problem = generateWithUnique(() => item.generator(generatorContext, i));
    grid.insertAdjacentHTML('beforeend', renderItem(problem, i));
  }

  sheet.appendChild(grid);
  return sheet;
}
