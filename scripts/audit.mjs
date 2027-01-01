#!/usr/bin/env node
'use strict';

/**
 * 카탈로그 무결성 · 아키텍처 감사 스크립트
 *
 * 사용법:
 *   node scripts/audit.mjs
 *   node scripts/audit.mjs --strict-cycles
 *   node scripts/audit.mjs --snapshot path/to/baseline.json
 *   node scripts/audit.mjs --compare path/to/baseline.json [--allow-pdf-unified]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const APP_JS = path.join(ROOT, 'app', 'js');

import {
  WORKSHEET_CATALOG,
  catalogMap,
  GRADE_META,
  resolvePrereq,
} from '../app/js/catalog.js';
import { GRID_LAYOUTS, LAYOUT_PRESETS, getLayoutSpec } from '../app/js/layout.js';

const errors = [];
const warnings = [];

function checkCatalog() {
  const seenIds = new Set();

  for (const item of WORKSHEET_CATALOG) {
    if (seenIds.has(item.id)) {
      errors.push(`[중복 ID] ${item.id}`);
    }
    seenIds.add(item.id);

    if (!GRADE_META[item.grade]) {
      errors.push(`[잘못된 학기] ${item.id}: grade=${item.grade}`);
    } else if (!GRADE_META[item.grade].units[item.unit]) {
      errors.push(`[잘못된 단원] ${item.id}: unit=${item.unit}`);
    }

    if (item.section === '선수학습') {
      if (!item.from) errors.push(`[선수학습 from 누락] ${item.id}`);
      if (!item.source) errors.push(`[선수학습 source 누락] ${item.id}`);
    }

    if (item.source) {
      const resolved = resolvePrereq(item.source, item.grade);
      if (!resolved.action) {
        errors.push(`[source 참조 실패] ${item.id}: ${JSON.stringify(item.source)}`);
      }
    }
    if (Array.isArray(item.prereqs)) {
      for (const prereq of item.prereqs) {
        if (prereq && prereq.kind !== 'ext') {
          const resolved = resolvePrereq(prereq, item.grade);
          if (!resolved.action) {
            errors.push(`[prereqs 참조 실패] ${item.id}: ${JSON.stringify(prereq)}`);
          }
        }
      }
    }

    const spec = getLayoutSpec(item);
    if (spec && spec.preset && !LAYOUT_PRESETS.includes(spec.preset)) {
      errors.push(`[알 수 없는 layout 프리셋] ${item.id}: ${spec.preset}`);
    }

    if (item.kind !== 'diagnostic' && !GRID_LAYOUTS[item.grid]) {
      errors.push(`[알 수 없는 grid] ${item.id}: ${item.grid}`);
    }

    if (item.kind === 'diagnostic') {
      if (!Array.isArray(item.sourceIds) || item.sourceIds.length === 0) {
        errors.push(`[진단지 sourceIds 비어있음] ${item.id}`);
      } else {
        for (const sid of item.sourceIds) {
          if (!catalogMap[sid]) {
            errors.push(`[진단지 sourceId 없음] ${item.id} -> ${sid}`);
          }
        }
      }
    } else if (typeof item.generator !== 'function') {
      errors.push(`[generator 함수 누락] ${item.id}`);
    }
  }
}

function collectJsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectJsFiles(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

function gradeOrder(tag) {
  const m = /^g(\d)-(\d)$/.exec(tag);
  return m ? Number(m[1]) * 10 + Number(m[2]) : -1;
}

function checkImportGraph() {
  const files = collectJsFiles(APP_JS);
  const graph = new Map();
  const importRe = /(?:import|export)\s+[^'"]*?from\s+['"](\.[^'"]+)['"]/g;

  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8');
    const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const deps = [];
    for (const match of code.matchAll(importRe)) {
      const resolved = path.resolve(path.dirname(file), match[1]);
      deps.push(resolved);

      // 역방향 학년 제너레이터 의존성 검사
      const relFile = path.relative(APP_JS, file);
      const relDep = path.relative(APP_JS, resolved);
      const catMatch = /^catalogs\/(g\d-\d)\.js$/.exec(relFile);
      const genMatch = /^generators\/(g\d-\d)\//.exec(relDep);
      if (catMatch && genMatch && gradeOrder(genMatch[1]) > gradeOrder(catMatch[1])) {
        errors.push(`[역방향 학년 의존성] ${relFile} -> ${relDep}`);
      }
    }
    graph.set(file, deps);
  }

  const visited = new Set();
  const stack = [];
  const inStack = new Set();
  const cycles = [];

  function dfs(node) {
    visited.add(node);
    inStack.add(node);
    stack.push(node);

    for (const next of graph.get(node) || []) {
      if (!graph.has(next)) {
        errors.push(`[존재하지 않는 import] ${path.relative(ROOT, node)} -> ${path.relative(ROOT, next)}`);
        continue;
      }
      if (inStack.has(next)) {
        const start = stack.indexOf(next);
        const cycle = stack.slice(start).concat(next).map((p) => path.relative(APP_JS, p));
        cycles.push(cycle.join(' -> '));
      } else if (!visited.has(next)) {
        dfs(next);
      }
    }

    stack.pop();
    inStack.delete(node);
  }

  for (const file of files) {
    if (!visited.has(file)) dfs(file);
  }

  return cycles;
}

function buildSnapshot() {
  return WORKSHEET_CATALOG.map((item) => ({
    id: item.id,
    grade: item.grade,
    unit: item.unit,
    section: item.section,
    label: item.label,
    lessonRef: item.lessonRef,
    grid: item.grid,
    count: item.count,
    from: item.from,
    source: item.source,
    prereqs: item.prereqs,
    defaultFontScale: item.defaultFontScale,
    diagnosticFrom: item.diagnosticFrom,
    sourceIds: item.sourceIds,
    controls: item.controls,
    layout: item.layout,
    level: item.level,
    isDiagnostic: item.kind === 'diagnostic',
  }));
}

checkCatalog();
const cycles = checkImportGraph();

const args = process.argv.slice(2);
const snapshotIdx = args.indexOf('--snapshot');
const compareIdx = args.indexOf('--compare');
const strictCycles = args.includes('--strict-cycles');
const allowPdfUnified = args.includes('--allow-pdf-unified');

if (snapshotIdx !== -1 && args[snapshotIdx + 1]) {
  const target = path.resolve(args[snapshotIdx + 1]);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(buildSnapshot(), null, 2));
  console.log(`스냅샷 저장 완료: ${target} (${WORKSHEET_CATALOG.length}종)`);
}

if (compareIdx !== -1 && args[compareIdx + 1]) {
  const baseline = JSON.parse(fs.readFileSync(path.resolve(args[compareIdx + 1]), 'utf8'));
  const current = buildSnapshot();
  const baseMap = new Map(baseline.map((x) => [x.id, x]));
  const curMap = new Map(current.map((x) => [x.id, x]));

  let diffs = 0;
  for (const [id, b] of baseMap) {
    if (!curMap.has(id)) {
      errors.push(`[스냅샷 누락] ${id}`);
      diffs++;
      continue;
    }
    const c = curMap.get(id);
    for (const key of Object.keys(c)) {
      if (allowPdfUnified && key === 'layout' && b.isPdf) continue;
      if (JSON.stringify(b[key]) !== JSON.stringify(c[key])) {
        errors.push(`[스냅샷 변경] ${id}.${key}: ${JSON.stringify(b[key])} -> ${JSON.stringify(c[key])}`);
        diffs++;
      }
    }
  }
  for (const id of curMap.keys()) {
    if (!baseMap.has(id)) {
      errors.push(`[스냅샷 신규 항목] ${id}`);
      diffs++;
    }
  }
  if (diffs === 0) {
    console.log(`스냅샷 비교 통과: ${current.length}종 모두 일치`);
  }
}

if (cycles.length > 0) {
  const msg = `[순환 import ${cycles.length}건] ${cycles.slice(0, 5).join(' | ')}`;
  if (strictCycles) errors.push(msg);
  else warnings.push(msg);
}

console.log(`카탈로그 항목: ${WORKSHEET_CATALOG.length}종, 학기: ${Object.keys(GRADE_META).length}개`);
if (warnings.length) {
  console.log(`경고 ${warnings.length}건:`);
  warnings.forEach((w) => console.log('  WARN:', w));
}
if (errors.length) {
  console.error(`오류 ${errors.length}건:`);
  errors.forEach((e) => console.error('  ERR:', e));
  process.exit(1);
}
console.log('감사 통과 (오류 0건)');
