'use strict';

/**
 * URL 해시 라우팅 · localStorage 상태 저장 · 선수학습 이동/돌아가기 스택
 */

import {
  GRADE_META, catalogMap, getUnitMeta, formatGradeShort, resolvePrereq,
} from './catalog.js';

const LAST_STATE_KEY = 'mathWorksheet.lastState.v1';
const JUMP_BACK_LIMIT = 10;

/* ── 마지막 선택 기억 (브라우저 localStorage) ── */

export function readLastState() {
  try {
    const raw = localStorage.getItem(LAST_STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function writeLastState(state) {
  if (!state || !state.sheet) return;
  try {
    localStorage.setItem(LAST_STATE_KEY, JSON.stringify(state));
  } catch (e) { /* 사생활 보호 모드 등에서 저장이 막혀도 동작에는 지장 없음 */ }
}

/* ── URL 해시 (#학기/단원/학습지) ── */

export function buildHash(grade, unit, sheet) {
  return `#${grade}/${unit}/${sheet}`;
}

export function pushOrReplaceHash(hash, push = false) {
  if (location.hash === hash) return;
  try {
    if (push) history.pushState(null, '', hash);
    else history.replaceState(null, '', hash);
  } catch (e) { /* file:// 등에서 실패해도 동작에는 지장 없음 */ }
}

export function parseHash() {
  const raw = decodeURIComponent((location.hash || '').replace(/^#/, ''));
  if (!raw) return null;
  const [grade, unit, sheet] = raw.split('/');
  if (!GRADE_META[grade]) return null;
  const action = { grade };
  if (unit && getUnitMeta(grade, unit)) action.unit = unit;
  if (sheet && catalogMap[sheet] && catalogMap[sheet].grade === grade) {
    action.sheet = sheet;
    action.unit = catalogMap[sheet].unit;
  }
  return action;
}

/* ── 선수학습 ↔ 원본 이동 대상 계산 ── */

export function getJumpTargets(item) {
  if (!item) return [];
  const targets = [];
  const seen = new Set();
  const add = (label, action) => {
    if (!action) return;
    const key = `${action.grade}/${action.unit}/${action.sheet || ''}/${action.section || ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    targets.push({ label, action });
  };

  // 1) 선수학습 복제본 → 원래 학년 학습지
  if (item.source) {
    const r = resolvePrereq(item.source, item.grade);
    if (r.action) add(`${formatGradeShort(r.action.grade)} 학습지로 이동`, r.action);
  }
  // 2) 카탈로그 prereqs (앞 학년 단원·학습지)
  (item.prereqs || []).forEach((p) => {
    const r = resolvePrereq(p, item.grade);
    if (r.action) add(`선수학습: ${r.label}`, r.action);
  });
  return targets;
}

/* ── 돌아가기 스택 ── */

const jumpBackStack = [];

export function pushJumpBack(location) {
  jumpBackStack.push(location);
  if (jumpBackStack.length > JUMP_BACK_LIMIT) jumpBackStack.shift();
}

export function pruneJumpBack(here) {
  while (jumpBackStack.length) {
    const top = jumpBackStack[jumpBackStack.length - 1];
    const gone = !GRADE_META[top.grade] || !catalogMap[top.sheet];
    if (gone || (top.grade === here.grade && top.unit === here.unit)) jumpBackStack.pop();
    else break;
  }
}

export function peekJumpBack(here) {
  pruneJumpBack(here);
  return jumpBackStack[jumpBackStack.length - 1] || null;
}

export function popJumpBack(here) {
  pruneJumpBack(here);
  return jumpBackStack.pop() || null;
}
