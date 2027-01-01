'use strict';

/**
 * UI 컨트롤러 (진입점)
 *
 * 학년·단원·연습지 드롭다운, 난이도/단 선택, 버튼 이벤트를 받아
 * navigation.js(라우팅·저장), fit-engine.js(오프스크린 측정·피팅), renderers.js(시트 조립)를 연결합니다.
 */

import {
  GRADE_META, DEFAULT_GRADE_ID,
  catalogMap, getUnitsOfGrade, getUnitMeta, getWorksheetsByUnit, getGradeMeta,
  formatGradeShort,
} from './catalog.js';
import { createDiagnosticSheets, getWorksheetLimit } from './renderers.js';
import {
  getSafeWorksheetLimit, generateFittedPages, fitDiagnosticBlocks,
} from './fit-engine.js';
import {
  readLastState, writeLastState,
  buildHash, pushOrReplaceHash, parseHash,
  getJumpTargets, pushJumpBack, peekJumpBack, popJumpBack,
} from './navigation.js';

const DEFAULT_STAGE = 2;
// 난이도 버튼 라벨 (catalog controls.*Difficulty.labels 로 학습지별 덮어쓰기 가능)
const STAGE_LABELS = {
  numberStage: { labels: ['1~20', '20~50', '50~99'], hint: '계산에 쓰는 수의 범위' },
  fractionStage: { labels: ['쉬움', '보통', '어려움'], hint: '분모와 자연수 부분의 크기 (쉬움 = 작은 수)' },
};

let answerShown = false;
let selectedGugudanDans = [2];
let selectedNumberStage = DEFAULT_STAGE;
let selectedFractionStage = DEFAULT_STAGE;
let currentJumpTargets = [];
let fontCheckTimer = null;

/* ── 현재 선택 조회 ── */

function currentGradeId() {
  return document.getElementById('gradeSelect').value;
}

function getCurrentUnitId() {
  return document.getElementById('unitSelect').value;
}

function currentWorksheetItem() {
  return catalogMap[document.getElementById('worksheetSelect').value];
}

function currentLocation() {
  return {
    grade: currentGradeId(),
    unit: getCurrentUnitId(),
    sheet: document.getElementById('worksheetSelect').value,
  };
}

function getCurrentFontScale() {
  return parseFloat(document.getElementById('fontScale').value) || 1;
}

/* ── 드롭다운 채우기 ── */

function populateGradeSelect() {
  const gradeSelect = document.getElementById('gradeSelect');
  gradeSelect.innerHTML = Object.values(GRADE_META)
    .map((g) => `<option value="${g.id}">${g.name}</option>`)
    .join('');
  gradeSelect.value = DEFAULT_GRADE_ID;
}

function populateUnitSelect(gradeId) {
  const unitSelect = document.getElementById('unitSelect');
  const units = getUnitsOfGrade(gradeId);
  unitSelect.innerHTML = Object.entries(units)
    .map(([id, meta]) => `<option value="${id}">${meta.short}: ${meta.name}</option>`)
    .join('');
}

function populateWorksheetSelect(gradeId, unitId, preferredId) {
  const worksheetSelect = document.getElementById('worksheetSelect');
  const items = getWorksheetsByUnit(gradeId, unitId);
  worksheetSelect.innerHTML = items.map((item) => {
    // `from` 이 명시된 항목 (선수학습) 만 출처 태그 표시. 본단원은 생략 (2026-05-02).
    const tag = item.from ? ` (${formatGradeShort(item.from)})` : '';
    // [본단원] 머리표는 쓰지 않는다 (2026-11-20). [선수학습]·[진단지]만 표시.
    const prefix = item.section === '본단원' ? '' : `[${item.section}] `;
    return `<option value="${item.id}">${prefix}${item.label}${tag}</option>`;
  }).join('');

  const firstMain = items.find((item) => item.section === '본단원');
  const fallbackId = (firstMain || items[0] || {}).id;
  const nextId = preferredId && items.some((item) => item.id === preferredId) ? preferredId : fallbackId;
  if (nextId) {
    const item = catalogMap[nextId];
    worksheetSelect.value = nextId;
    applyWorksheetDefaults(item);
  }
  updatePreDiagnosticButton();
}

/* ── 학습지별 조절 컨트롤 (곱셈구구 단 / 자연수·분수 난이도) ── */

function isGugudanDanControlled(item) {
  return Boolean(item && item.controls && item.controls.gugudanDan);
}

function getNumberStageControl(item) {
  return item && item.controls && item.controls.numberDifficulty;
}

function getFractionStageControl(item) {
  return item && item.controls && item.controls.fractionDifficulty;
}

function clampStageToAllowed(stage, allowedStages) {
  if (!Array.isArray(allowedStages) || allowedStages.length === 0) return stage;
  if (allowedStages.includes(stage)) return stage;
  return allowedStages.reduce((best, s) => (Math.abs(s - stage) < Math.abs(best - stage) ? s : best));
}

function getCurrentGeneratorContext(item) {
  if (isGugudanDanControlled(item)) return { gugudanDans: selectedGugudanDans.slice() };
  const numCtl = getNumberStageControl(item);
  if (numCtl) {
    const allowed = numCtl.stages || [1, 2, 3];
    return { numberStage: clampStageToAllowed(selectedNumberStage, allowed) };
  }
  const fracCtl = getFractionStageControl(item);
  if (fracCtl) {
    const allowed = fracCtl.stages || [1, 2, 3];
    return { fractionStage: clampStageToAllowed(selectedFractionStage, allowed) };
  }
  return {};
}

function updateGugudanDanControl(item) {
  const control = document.getElementById('gugudanDanControl');
  if (!control) return;

  const enabled = isGugudanDanControlled(item);
  control.hidden = !enabled;
  control.querySelectorAll('.dan-button').forEach((button) => {
    const active = selectedGugudanDans.includes(Number(button.dataset.dan));
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function updateStageControl(controlId, datasetKey, item, getControlMeta, currentStage) {
  const control = document.getElementById(controlId);
  if (!control) return;

  const meta = getControlMeta(item);
  control.hidden = !meta;
  if (!meta) return;

  const allowed = meta.stages || [1, 2, 3];
  const effectiveStage = clampStageToAllowed(currentStage, allowed);
  const labelSet = STAGE_LABELS[datasetKey] || { labels: [], hint: '' };
  const labels = meta.labels || labelSet.labels;
  control.title = meta.hint || labelSet.hint;
  control.querySelectorAll('.dan-button').forEach((button) => {
    const stage = Number(button.dataset[datasetKey]);
    if (labels[stage - 1]) button.textContent = labels[stage - 1];
    const isAllowed = allowed.includes(stage);
    button.disabled = !isAllowed;
    button.classList.toggle('is-disabled', !isAllowed);
    const active = isAllowed && stage === effectiveStage;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function updateAllStageControls(item) {
  updateGugudanDanControl(item);
  updateStageControl('numberStageControl', 'numberStage', item, getNumberStageControl, selectedNumberStage);
  updateStageControl('fractionStageControl', 'fractionStage', item, getFractionStageControl, selectedFractionStage);
}

/* ── 글자 크기 · 문항 수 한도 · 기본값 동기화 ── */

function applyFontScaleVars(scale) {
  const container = document.getElementById('sheets-container');
  container.style.setProperty('--font-scale', scale);
  container.style.setProperty('--pdf-scale', scale);
}

function getDefaultFontScale(item) {
  if (!item) return 1;
  if (item.defaultFontScale) return item.defaultFontScale;
  const gradeMeta = getGradeMeta(item.grade);
  return (gradeMeta && gradeMeta.defaultFontScale) || 1;
}

function applyWorksheetDefaultFontScale(item) {
  if (!item) return;
  const fontScaleSelect = document.getElementById('fontScale');
  const nextValue = String(getDefaultFontScale(item));
  if (fontScaleSelect.value === nextValue) return;
  fontScaleSelect.value = nextValue;
  applyFontScaleVars(nextValue);
}

function updateSelectedMeta() {
  const item = currentWorksheetItem();
  if (!item) return;
  const countInput = document.getElementById('problemCount');
  const fontScale = getCurrentFontScale();
  const generatorContext = getCurrentGeneratorContext(item);
  const limit = getSafeWorksheetLimit(item, fontScale, generatorContext);
  countInput.placeholder = limit;
  countInput.dataset.max = limit;
  if (countInput.value) {
    countInput.value = Math.min(parseInt(countInput.value, 10) || limit, limit);
  }
}

function updateFontOptions(item) {
  const select = document.getElementById('fontScale');
  Array.from(select.options).forEach((option) => {
    option.disabled = false;
    option.textContent = option.textContent.replace(/ \(너무 큼\)$/, '');
  });
  clearTimeout(fontCheckTimer);
  if (!item || item.kind === 'diagnostic') return;
  fontCheckTimer = setTimeout(() => {
    if (currentWorksheetItem() !== item) return;
    const ctx = getCurrentGeneratorContext(item);
    Array.from(select.options).forEach((option) => {
      const scale = parseFloat(option.value);
      if (!(scale > 1)) return;
      if (getWorksheetLimit(item, scale) <= 1) return;
      if (getSafeWorksheetLimit(item, scale, ctx) > 1) return;
      option.disabled = true;
      option.textContent += ' (너무 큼)';
    });
  }, 50);
}

function applyWorksheetDefaults(item) {
  if (!item) return;
  selectedNumberStage = DEFAULT_STAGE;
  selectedFractionStage = DEFAULT_STAGE;
  applyWorksheetDefaultFontScale(item);
  const countGroup = document.getElementById('problemCount').closest('.input-group');
  if (countGroup) countGroup.hidden = item.kind === 'diagnostic';
  document.getElementById('problemCount').value = '';
  updateAllStageControls(item);
  updateJumpControl(item);
  updateSelectedMeta();
  updateFontOptions(item);
}

/* ── 선수학습 진단지 버튼 · 선수학습 이동 · 상태 저장 ── */

function getPreDiagnosticItem(gradeId, unitId) {
  return getWorksheetsByUnit(gradeId, unitId)
    .find((item) => item.kind === 'diagnostic' && item.diagnosticFrom !== 'level') || null;
}

function updatePreDiagnosticButton() {
  const button = document.getElementById('preDiagnosticButton');
  if (!button) return;
  button.hidden = !getPreDiagnosticItem(currentGradeId(), getCurrentUnitId());
}

function saveLastState() {
  const sheet = document.getElementById('worksheetSelect').value;
  if (!sheet) return;
  writeLastState({
    grade: currentGradeId(),
    unit: getCurrentUnitId(),
    sheet,
    pageCount: parseInt(document.getElementById('pageCount').value, 10) || 1,
    fontScale: document.getElementById('fontScale').value,
    numberStage: selectedNumberStage,
    fractionStage: selectedFractionStage,
    gugudanDans: selectedGugudanDans,
  });
}

function restoreLastSettings(state) {
  if (!state || state.sheet !== document.getElementById('worksheetSelect').value) return;
  const pageCount = parseInt(state.pageCount, 10);
  if (pageCount >= 1 && pageCount <= 20) document.getElementById('pageCount').value = pageCount;

  const fontSelect = document.getElementById('fontScale');
  const fontOption = Array.from(fontSelect.options).find((o) => o.value === String(state.fontScale));
  if (fontOption) {
    fontSelect.value = fontOption.value;
    applyFontScaleVars(fontOption.value);
  }
  if ([1, 2, 3].includes(state.numberStage)) selectedNumberStage = state.numberStage;
  if ([1, 2, 3].includes(state.fractionStage)) selectedFractionStage = state.fractionStage;
  if (Array.isArray(state.gugudanDans)) {
    const dans = state.gugudanDans.filter((d) => Number.isInteger(d) && d >= 2 && d <= 9);
    if (dans.length) selectedGugudanDans = [...new Set(dans)].sort((x, y) => x - y);
  }
  const item = catalogMap[state.sheet];
  updateAllStageControls(item);
  updateSelectedMeta();
}

function syncHash(push = false) {
  saveLastState();
  const hash = buildHash(currentGradeId(), getCurrentUnitId(), document.getElementById('worksheetSelect').value);
  pushOrReplaceHash(hash, push);
}

function updateJumpBackButton() {
  const back = document.getElementById('jumpBackButton');
  if (!back) return;
  const top = peekJumpBack(currentLocation());
  back.hidden = !top;
  if (!top) return;
  const unitMeta = getUnitMeta(top.grade, top.unit);
  const unitName = unitMeta && unitMeta.name ? ` ${unitMeta.name}` : '';
  back.textContent = `← 돌아가기 (${formatGradeShort(top.grade)}${unitName})`;
  back.title = catalogMap[top.sheet] ? catalogMap[top.sheet].label : '';
}

function updateJumpControl(item) {
  const button = document.getElementById('jumpButton');
  const select = document.getElementById('jumpSelect');
  if (!button || !select) return;
  updateJumpBackButton();
  currentJumpTargets = getJumpTargets(item);

  button.hidden = currentJumpTargets.length !== 1;
  select.hidden = currentJumpTargets.length < 2;
  if (currentJumpTargets.length === 1) {
    button.textContent = `${currentJumpTargets[0].label} →`;
  } else if (currentJumpTargets.length > 1) {
    select.innerHTML = ['<option value="">선수학습으로 이동…</option>']
      .concat(currentJumpTargets.map((t, i) => `<option value="${i}">${t.label}</option>`))
      .join('');
    select.value = '';
  }
}

function jumpTo(index) {
  const target = currentJumpTargets[index];
  if (!target) return;
  pushJumpBack(currentLocation());
  navigateTo(target.action, { push: true });
}

function jumpBack() {
  const top = popJumpBack(currentLocation());
  if (top) navigateTo(top, { push: true });
}

function navigateTo(action, { push = false, generateNow = true } = {}) {
  if (!action || !GRADE_META[action.grade]) return;
  const gradeSelect = document.getElementById('gradeSelect');
  const unitSelect = document.getElementById('unitSelect');
  gradeSelect.value = action.grade;
  populateUnitSelect(action.grade);
  const unitId = action.unit && getUnitMeta(action.grade, action.unit)
    ? action.unit
    : Object.keys(getUnitsOfGrade(action.grade))[0];
  unitSelect.value = unitId;

  let preferredId = action.sheet && catalogMap[action.sheet] ? action.sheet : null;
  if (!preferredId && action.section) {
    const first = getWorksheetsByUnit(action.grade, unitId).find((item) => item.section === action.section);
    if (first) preferredId = first.id;
  }

  populateWorksheetSelect(action.grade, unitId, preferredId);
  syncHash(push);
  if (generateNow) generate('replace');
}

/* ── 학습지 생성 · 정답 토글 ── */

function generate(mode) {
  const container = document.getElementById('sheets-container');
  const problemCountInput = document.getElementById('problemCount');
  const pageCount = Math.min(20, Math.max(1, parseInt(document.getElementById('pageCount').value, 10) || 1));
  const item = currentWorksheetItem();
  if (!item) return;
  saveLastState();

  const customCount = parseInt(problemCountInput.value, 10);
  const fontScale = getCurrentFontScale();
  const generatorContext = getCurrentGeneratorContext(item);
  applyFontScaleVars(fontScale);

  if (mode === 'replace') container.innerHTML = '';
  container.classList.remove('answers-shown');
  answerShown = false;

  if (item.kind === 'diagnostic') {
    const totalCount = getWorksheetLimit(item);
    for (let i = 0; i < pageCount; i++) {
      createDiagnosticSheets(item, fontScale).forEach((sheet) => {
        container.appendChild(sheet);
        fitDiagnosticBlocks(sheet);
      });
    }
    problemCountInput.value = '';
    problemCountInput.dataset.max = totalCount;
    problemCountInput.placeholder = totalCount;
    return;
  }

  const { sheets, fittedCount } = generateFittedPages(item, {
    pageCount, customCount, fontScale, generatorContext,
  });
  sheets.forEach((sheet) => container.appendChild(sheet));

  if (!customCount || customCount > fittedCount) {
    problemCountInput.value = customCount > fittedCount ? fittedCount : '';
    problemCountInput.dataset.max = fittedCount;
    problemCountInput.placeholder = fittedCount;
  }
}

function toggleAnswers() {
  answerShown = !answerShown;
  document.getElementById('sheets-container').classList.toggle('answers-shown', answerShown);
}

/* ── 이벤트 바인딩 ── */

function bindStageControl(controlId, datasetKey, getControlMeta, setStage) {
  document.getElementById(controlId).addEventListener('click', (event) => {
    const button = event.target.closest('.dan-button');
    if (!button || button.disabled) return;

    const stage = Number(button.dataset[datasetKey]);
    if (![1, 2, 3].includes(stage)) return;

    const item = currentWorksheetItem();
    const meta = getControlMeta(item);
    if (!meta) return;
    const allowed = meta.stages || [1, 2, 3];
    if (!allowed.includes(stage)) return;

    setStage(stage);
    updateAllStageControls(item);
    updateSelectedMeta();
    generate('replace');
  });
}

document.getElementById('gradeSelect').addEventListener('change', (event) => {
  const gradeId = event.target.value;
  populateUnitSelect(gradeId);
  const firstUnitId = Object.keys(getUnitsOfGrade(gradeId))[0];
  populateWorksheetSelect(gradeId, firstUnitId);
  syncHash();
});

document.getElementById('unitSelect').addEventListener('change', (event) => {
  populateWorksheetSelect(currentGradeId(), event.target.value);
  syncHash();
});

document.getElementById('preDiagnosticButton').addEventListener('click', () => {
  const item = getPreDiagnosticItem(currentGradeId(), getCurrentUnitId());
  if (!item) return;
  navigateTo({ grade: item.grade, unit: item.unit, sheet: item.id }, { push: true });
});

document.getElementById('worksheetSelect').addEventListener('change', () => {
  applyWorksheetDefaults(currentWorksheetItem());
  syncHash();
});

document.getElementById('jumpButton').addEventListener('click', () => jumpTo(0));
document.getElementById('jumpBackButton').addEventListener('click', jumpBack);
document.getElementById('jumpSelect').addEventListener('change', (event) => {
  if (event.target.value === '') return;
  jumpTo(Number(event.target.value));
});

window.addEventListener('popstate', () => {
  const action = parseHash();
  if (action) navigateTo(action, { push: false });
});

document.getElementById('problemCount').addEventListener('input', (event) => {
  event.target.value = event.target.value.replace(/[^\d]/g, '');
});
document.getElementById('problemCount').addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  generate('replace');
});

document.getElementById('gugudanDanControl').addEventListener('click', (event) => {
  const button = event.target.closest('.dan-button');
  if (!button) return;

  const dan = Number(button.dataset.dan);
  if (!Number.isInteger(dan) || dan < 2 || dan > 9) return;

  if (selectedGugudanDans.includes(dan)) {
    if (selectedGugudanDans.length === 1) return;
    selectedGugudanDans = selectedGugudanDans.filter((value) => value !== dan);
  } else {
    selectedGugudanDans = [...selectedGugudanDans, dan].sort((a, b) => a - b);
  }

  const item = currentWorksheetItem();
  updateAllStageControls(item);
  updateSelectedMeta();
  if (isGugudanDanControlled(item)) generate('replace');
});

bindStageControl('numberStageControl', 'numberStage', getNumberStageControl, (s) => { selectedNumberStage = s; });
bindStageControl('fractionStageControl', 'fractionStage', getFractionStageControl, (s) => { selectedFractionStage = s; });

document.getElementById('fontScale').addEventListener('change', () => {
  applyFontScaleVars(document.getElementById('fontScale').value);
  updateSelectedMeta();
  saveLastState();
});

document.getElementById('pageCount').addEventListener('change', saveLastState);

document.getElementById('refreshButton').addEventListener('click', () => generate('replace'));
document.getElementById('appendButton').addEventListener('click', () => generate('append'));
document.getElementById('answerButton').addEventListener('click', toggleAnswers);
document.getElementById('printButton').addEventListener('click', () => window.print());

/* ── 초기화 ── */

populateGradeSelect();
const initialAction = parseHash();
const lastState = readLastState();
if (initialAction) {
  navigateTo(initialAction, { push: false });
} else if (lastState && GRADE_META[lastState.grade]) {
  navigateTo(
    { grade: lastState.grade, unit: lastState.unit, sheet: catalogMap[lastState.sheet] ? lastState.sheet : null },
    { push: false, generateNow: false },
  );
  restoreLastSettings(lastState);
  generate('replace');
} else {
  populateUnitSelect(DEFAULT_GRADE_ID);
  const firstUnitId = Object.keys(getUnitsOfGrade(DEFAULT_GRADE_ID))[0];
  populateWorksheetSelect(DEFAULT_GRADE_ID, firstUnitId);
  generate('replace');
}
