# 코드 구조 설명서 (ARCHITECTURE)

> 이 문서는 **코드의 내부 구조**를 설명합니다.
> 사용자 안내는 [../README.md](../README.md), AI 협업 규칙은 [../AGENTS.md](../AGENTS.md) 참고.

## 한 장으로 보는 레이어 & 데이터 흐름

```text
┌────────────────────────────────────────────────────────────────────┐
│ 1. UI / 컨트롤러 계층                                              │
│    worksheet.html + js/app.js + js/navigation.js                   │
│    (드롭다운·난이도·버튼 이벤트 / URL 해시·localStorage·돌아가기)  │
└────────────────────────────────┬───────────────────────────────────┘
                                 │
              ┌──────────────────┴──────────────────┐
              ▼                                     ▼
┌───────────────────────────┐         ┌──────────────────────────────┐
│ 2. 카탈로그 / 메타 계층    │         │ 3. 측정 · 레이아웃 계층       │
│  catalog-builder.js (DSL) │         │  layout.js (정적 그리드 계산) │
│   ▲                       │         │  fit-engine.js (DOM 실측 보정)│
│  catalogs/g1-1..g6-2.js   │         └──────────────┬───────────────┘
│   ▲                       │                        │
│  catalog.js (통합 조회)   │                        │
└─────────────┬─────────────┘                        │
              └──────────────────┬───────────────────┘
                                 ▼
┌────────────────────────────────────────────────────────────────────┐
│ 4. 시트 렌더링 계층 (단일 파이프라인)                               │
│    renderers.js ──▶ renderers/sheet.js                             │
│                 ──▶ renderers/diagnostic.js (선수학습·수준 진단지)  │
│                 ──▶ renderers/vertical-grid.js (자연수·소수 격자)   │
└────────────────────────────────┬───────────────────────────────────┘
                                 │ 문항 생성 (sheet-context.js 중복 방지)
                                 ▼
┌───────────────────────────┐         ┌──────────────────────────────┐
│ 5. 문제 생성 계층          │  data   │ 6. 템플릿 · 조각 계층         │
│  generators/common/       │ ──────▶ │  templates.js                │
│  generators/g{학년}-{학기}/│         │   └ templates/{primitives,   │
│  generators/calc-steps.js │         │      arithmetic, decimal,    │
│  utils.js (순수 수학 유틸) │         │      fraction, fraction-focus│
│  sheet-context.js         │         │      mul-principle}.js       │
└───────────────────────────┘         │  helpers.js + svg-shapes.js  │
                                      │  css/worksheet.css (7분할)   │
                                      └──────────────────────────────┘
```

**핵심 원칙**:
1. **단방향 의존성(DAG)**: 순환 import 없음 (`catalog-builder.js ← catalogs/g*.js ← catalog.js`), 저학년 카탈로그가 상위 학년 제너레이터를 역참조하지 않음.
2. **데이터와 표현의 분리**: 제너레이터는 순수 데이터만, 템플릿(`T.xxx`)은 HTML/풀이 과정만 책임짐.
3. **단일 렌더링 파이프라인**: 일반 가로/세로셈, 분수 단계 풀이, 소수 격자, 자연수 세로셈 격자(`T.pdfAddSub` 등) 모두 동일한 `item.generator` + `layout` 프리셋 경로로 렌더링됨.
4. **하위 계층 DOM 무의존**: `utils.js`·`sheet-context.js`·`generators/`는 브라우저 DOM 없이 Node.js에서 직접 검증 가능.

## 주요 모듈 역할

| 파일 / 폴더 | 역할 |
|---|---|
| `app/worksheet.html` | HTML 껍데기 (컨트롤 카드 + 시트 컨테이너) |
| `app/css/worksheet.css` | 7개 도메인 CSS(`controls`, `sheet-core`, `fraction-shapes`, `origin-decimal`, `diagnostic`, `special-practice`, `print-responsive`) `@import` 진입점 |
| `app/js/app.js` | UI 이벤트 바인딩, 드롭다운·난이도 동기화, 생성 오케스트레이션 |
| `app/js/navigation.js` | URL 해시(`#학기/단원/학습지`), `localStorage` 상태 저장, 선수학습 이동·돌아가기 스택 |
| `app/js/fit-engine.js` | 오프스크린 DOM 실측, 오버플로 검사, 쪽별 문항 수 자동 맞춤, 진단지 블록 1열 보정 |
| `app/js/layout.js` | 그리드 레이아웃 점수 계산 + 배치 프리셋(`LAYOUT_PRESETS`, 세로셈 격자 프리셋 포함) |
| `app/js/catalog-builder.js` | 카탈로그 DSL (`defineUnit`, `선수학습`, `선수복제`, `차시`, `학습지`, `진단지`, `수준진단지`, `ext`, `unitRef`, `sheetRef`) |
| `app/js/catalog.js` | 12개 학기(`g1-1`~`g6-2`) 통합 레지스트리 + 메타/조회 헬퍼(`formatGradeShort`, `resolvePrereq` 등) |
| `app/js/catalogs/g{학년}-{학기}.js` | 학기별 단원·학습지 정의 (12개 파일) |
| `app/js/renderers.js` + `renderers/` | 시트 조립(`sheet.js`), 진단지·판정표(`diagnostic.js`), 세로셈 격자(`vertical-grid.js`) |
| `app/js/templates.js` + `templates/` | 도메인별 풀이 과정 템플릿(`T.xxx`), `simpleCalc()`, `bindTemplate()` |
| `app/js/helpers.js` + `svg-shapes.js` | 분수·빈칸·수모형·가르기 HTML 조각(`helpers.js`)과 SVG 도형·넓이 모델(`svg-shapes.js`) |
| `app/js/utils.js` | 순수 수학·한국어 조사(`josa`)·난이도 범위 함수 (상태/DOM 없음) |
| `app/js/sheet-context.js` | 한 장 단위 중복 방지(`generateWithUnique`) 및 유형 균등 배분(`pickBalanced`) |
| `app/js/generators/` | 학기별(`g1-1`~`g6-2`) 및 공용(`common/arithmetic.js`, `calc-steps.js`) 문제 데이터 생성기 |
| `scripts/audit.mjs`, `scripts/validate.mjs` | 카탈로그/의존성/스냅샷 감사 및 전 학습지 무작위 회귀 검증 스크립트 (Vercel 배포 제외) |

## 카탈로그 빌더

`catalog-builder.js` 의 빌더 함수를 학기별 카탈로그(`catalogs/g{학년}-{학기}.js`)에서 호출해 학습지를 등록합니다.

```js
import { defineUnit, 진단지, 선수학습, 선수복제, 차시, 학습지 } from '../catalog-builder.js';
import { T, simpleCalc } from '../templates.js';

defineUnit('g5-1', 'u1', '자연수의 혼합계산', [
  진단지({ id: 'u1_pre_diagnostic' }),
  선수학습({}, [
    선수복제(g21, 'u3_main_add_2d_vertical', 'u1_pre_add_2d', { label: '두 자리 수 덧셈' }),
  ]),
  차시('1차시 덧셈과 뺄셈', { grid: 'standard', count: 20 }, [
    학습지('덧셈·뺄셈 혼합(순서)', T.horizontal, genU1MainAddSubOrder, { id: 'u1_main_addsub_order' }),
    학습지('덧셈·뺄셈 혼합(순서) 계산 과정', T.mixedCalcStep, genU1MainAddSubOrder, {
      id: 'u1_main_addsub_order_step', layout: 'twoCol', grid: 'concept', count: 10,
    }),
  ]),
]);
```

| 빌더 | 의미 |
|---|---|
| `defineUnit(gradeId, unitId, unitName, groups)` | 단원 정의 (ID에 `g{학년}-{학기}_` prefix 자동 부착) |
| `선수학습(defaults, items)` | 선수학습 그룹 |
| `선수복제(sourceGrade, sourceLocalId, localId, [overrides])` | 앞 학기 본단원 학습지를 `[선수학습]`으로 복제 (`from`·`source`·배치·생성기 자동 상속) |
| `진단지([overrides])` / `수준진단지([overrides])` | 선수학습 진단지 / 수준별 진단지 + 교사용 판정표 |
| `차시(lessonRef, [defaults], items)` | 본단원 차시 그룹 |
| `학습지(label, [template], generator, [overrides])` | 개별 학습지 정의 |

## 주요 템플릿 (`T.xxx`)

- **자연수 (`templates/arithmetic.js`)**: `T.horizontal`, `T.mixedCalcStep`, `T.vertical`, `T.longDiv`, `T.pdfAddSub`, `T.pdfMulShort`, `T.pdfMulLong`, `T.pdfDiv`, `T.makeTenAddStep`, `T.teenBorrowStep`, `T.twoDigitOneDigitCarryStep`, `T.verticalSplitPractice`, `T.borrowPracticeV2`, `T.divMethod`, `T.concept`, `T.relation`, `T.shape`
- **소수 (`templates/decimal.js`)**: `T.decimalVertical`, `T.decimalHorizontal`, `T.decimalFracStep`, `T.decimalNaturalStep`, `T.decimalNaturalHorizontal`, `T.decimalLongDiv`
- **분수 (`templates/fraction.js`, `fraction-focus.js`)**: `T.fracCompare`, `T.equivFracChoice`, `T.fracConvert`, `T.fracLcdStep`, `T.mixedImproperStep`, `T.mixedSeparateStep`, `T.sameFracAddGe1Step`, `T.oneMinusFracStep`, `T.intMinusFracStep`, `T.intMinusMixedStep`, `T.sameMixedAddCarryStep`, `T.sameMixedSubBorrowStep`, `T.sameFracMixed`, `T.sameFracMixedSimple`, `T.fracMulStep`, `T.mixedMulSeparateStep`, `T.fracAreaModel`, `T.mixedAreaModel`, `T.fracDivStep`, `T.fracFocusGuided`, `T.fracFocusErrorFix`
- **곱셈 원리 (`templates/mul-principle.js`)**: `T.mul2d2dTens`, `T.mul2d2dArea`, `T.mul2d2dSplit`, `T.mul2d2dVertical`, `T.mul2d2dErrorFix`, `T.mul2d2dSentence`
- **단순 계산 변환**: `simpleCalc(T.xxxStep)` — `compact(data)`가 있는 단계 풀이 템플릿을 한 줄 `식 = □` 단순 계산 템플릿으로 변환

## 검증 절차

새 학습지 추가 또는 구조 변경 후 아래 두 명령을 실행해 검증합니다:

```bash
node scripts/audit.mjs --strict-cycles
node scripts/validate.mjs 500
```

그다음 로컬 서버에서 브라우저로 열어 "새로 만들기" · "정답 보기" · "인쇄 미리보기" 를 확인합니다.
