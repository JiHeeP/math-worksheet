#!/usr/bin/env node
'use strict';

/**
 * 전체 학습지 생성기 회귀 검증 스크립트 (DOM 미의존 순수 Node.js 실행)
 *
 * 사용법:
 *   node scripts/validate.mjs [trials=200]
 */

import { WORKSHEET_CATALOG } from '../app/js/catalog.js';
import { resetSheetContext, generateWithUnique } from '../app/js/sheet-context.js';

const trials = Math.max(1, parseInt(process.argv[2], 10) || 200);
const BAD_TOKEN_RE = /\b(NaN|undefined|Infinity)\b/;
const NEG_ANS_RE = /data-ans="-\d/;

const failures = [];
let checkedSheets = 0;
let checkedProblems = 0;

function inspectProblem(sheetId, label, problem) {
  if (!problem || typeof problem !== 'object') {
    failures.push(`${sheetId} (${label}): 문제 객체가 비어 있음`);
    return false;
  }

  const serialized = JSON.stringify(problem);
  if (BAD_TOKEN_RE.test(serialized)) {
    failures.push(`${sheetId} (${label}): 비정상 토큰 발견 -> ${serialized.slice(0, 160)}`);
    return false;
  }

  if (typeof problem.html === 'string' && NEG_ANS_RE.test(problem.html)) {
    failures.push(`${sheetId} (${label}): 음수 data-ans 발견 -> ${problem.html.slice(0, 160)}`);
    return false;
  }

  if (typeof problem.ans === 'number' && (!Number.isFinite(problem.ans) || problem.ans < 0)) {
    failures.push(`${sheetId} (${label}): 음수/비정상 숫자 답안 -> ans=${problem.ans}`);
    return false;
  }

  return true;
}

function contextsFor(item) {
  const ctl = item.controls;
  if (!ctl) return [{}];
  if (ctl.gugudanDan) return [{ gugudanDans: [2] }, { gugudanDans: [3, 7, 9] }];
  if (ctl.numberDifficulty) {
    return (ctl.numberDifficulty.stages || [1, 2, 3]).map((s) => ({ numberStage: s }));
  }
  if (ctl.fractionDifficulty) {
    return (ctl.fractionDifficulty.stages || [1, 2, 3]).map((s) => ({ fractionStage: s }));
  }
  return [{}];
}

for (const item of WORKSHEET_CATALOG) {
  if (item.kind === 'diagnostic') continue;
  checkedSheets++;

  const contexts = contextsFor(item);
  const perCtx = Math.max(10, Math.ceil(trials / contexts.length));

  for (const ctx of contexts) {
    resetSheetContext();
    let failedThisSheet = false;

    for (let i = 1; i <= perCtx; i++) {
      if ((i - 1) % 20 === 0) resetSheetContext();
      let problem;
      try {
        problem = generateWithUnique(() => item.generator(ctx, i));
      } catch (err) {
        failures.push(`${item.id} (${item.label}): 예외 발생 -> ${err.message}`);
        failedThisSheet = true;
        break;
      }

      checkedProblems++;
      if (!inspectProblem(item.id, item.label, problem)) {
        failedThisSheet = true;
        break;
      }

      if (item.generator && item.generator._template && item.generator._template.compact) {
        try {
          const compactProblem = item.generator._template.compact(item.generator._generator(ctx, i));
          if (!inspectProblem(item.id, `${item.label} [compact]`, compactProblem)) {
            failedThisSheet = true;
            break;
          }
        } catch (err) {
          failures.push(`${item.id} [compact]: 예외 발생 -> ${err.message}`);
          failedThisSheet = true;
          break;
        }
      }
    }

    if (failedThisSheet) break;
  }

  if (typeof item.diagnosticGenerator === 'function') {
    for (let i = 1; i <= 20; i++) {
      try {
        const dp = item.diagnosticGenerator({}, i);
        if (!inspectProblem(item.id, `${item.label} [diagnostic]`, dp)) break;
      } catch (err) {
        failures.push(`${item.id} [diagnostic]: 예외 발생 -> ${err.message}`);
        break;
      }
    }
  }
}

console.log(`검증 대상: ${checkedSheets}종 학습지, 총 ${checkedProblems.toLocaleString()}문항 실행`);
if (failures.length > 0) {
  console.error(`위반 ${failures.length}건:`);
  failures.slice(0, 30).forEach((f) => console.error('  FAIL:', f));
  process.exit(1);
}
console.log('생성기 회귀 검증 통과 (위반 0건)');
