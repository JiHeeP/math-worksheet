# 수학 학습지 만들기

초등학교 **수학 연습 문제지(워크시트)** 를 자동으로 생성하고 인쇄/PDF로 뽑을 수 있는 웹 도구입니다.
선생님과 학부모가 학생에게 줄 학습지를 빠르게 만들 수 있도록 돕습니다.

## 누구를 위한 것인가요?

- **선생님** — 단원/차시별로 즉석에서 학습지 출력
- **학부모** — 가정 학습용 연습 문제지 인쇄
- **학생** — 자기 주도 학습용

## 어떻게 사용하나요? (사용자)

### 웹에서 바로 쓰기

배포된 사이트에 접속해서 사용합니다. (Vercel 배포)

> 📌 배포 URL은 추후 여기에 추가

### 화면 사용법

1. **단원** 선택 (예: 1단원 자연수의 혼합계산)
2. **연습지** 선택 (예: 두 자리 수 덧셈)
3. **쪽수**, **문제 수**, **글자 크기** 조정
4. **새로 만들기** 버튼 → 무작위로 새 문제 생성
5. **이어 붙이기** → 같은 종류로 한 페이지 더 추가
6. **정답 보기** → 정답 표시 토글
7. **인쇄** → PDF 저장 또는 종이 인쇄

## 폴더 구조

```
math-worksheet/
├── README.md              ← (이 파일) 프로젝트 안내
├── AGENTS.md              ← AI 협업 가이드
├── CHANGELOG.md           ← 변경 이력
├── CURRICULUM.md          ← 1~6학년 교육과정 · 선수학습 매핑
├── vercel.json            ← Vercel 배포 설정 (출력 폴더·캐시·라우팅)
├── scripts/               ← 카탈로그 감사 · 생성기 회귀 검증 스크립트 (배포 제외)
│   ├── audit.mjs
│   └── validate.mjs
├── docs/
│   └── references/        ← 교육과정 참고 자료 (배포 제외)
└── app/                   ← 실제 앱 (Vercel 출력 대상)
    ├── ARCHITECTURE.md    ← 코드 구조 상세
    ├── worksheet.html     ← 진입점 (HTML 껍데기)
    ├── css/
    │   ├── worksheet.css  ← 스타일 통합 진입점 (@import)
    │   └── *.css          ← 도메인별 스타일 7종 (컨트롤·시트·분수·소수·진단지·인쇄 등)
    └── js/
        ├── app.js         ← UI 컨트롤러 + 초기화
        ├── navigation.js  ← URL 해시 · localStorage · 선수학습 이동/돌아가기
        ├── fit-engine.js  ← 오프스크린 DOM 실측 · 문항 수 자동 맞춤
        ├── layout.js      ← 그리드 레이아웃 계산 + 배치 프리셋
        ├── catalog-builder.js ← 카탈로그 빌더 DSL
        ├── catalog.js     ← 12개 학기 통합 레지스트리 · 조회
        ├── catalogs/      ← 학기별 카탈로그 (g1-1.js ~ g6-2.js)
        ├── renderers.js   ← 렌더러 진입점 + renderers/{sheet,diagnostic,vertical-grid}.js
        ├── templates.js   ← 템플릿 진입점 + templates/*.js
        ├── helpers.js     ← HTML 조각 + svg-shapes.js (SVG 도형·넓이 모델)
        ├── sheet-context.js ← 시트 단위 중복 방지 · 유형 균등 배분
        ├── utils.js       ← 순수 수학 · 조사 · 난이도 범위 유틸
        └── generators/    ← 공용(common/) + 학기별(g1-1 ~ g6-2) 문제 데이터 생성기
```

## 기술 스택

- **순수 HTML / CSS / JavaScript (ES Modules)**
- 빌드 도구 없음 (`<script type="module">` 로 브라우저 직접 로딩)
- **배포**: Vercel (정적 파일 호스팅)

학습 부담이 적도록 의도적으로 단순한 구성을 유지합니다.

## 개발자용 안내

### 로컬에서 실행하기

ES Modules는 `file://` 로 직접 열면 CORS 오류가 납니다. 로컬 서버가 필요해요.

```bash
# 방법 1: Python (대부분 macOS/Linux에 기본 설치)
cd app
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/worksheet.html 접속

# 방법 2: VS Code의 Live Server 확장 사용
# worksheet.html 우클릭 → "Open with Live Server"
```

### 새 학습지 추가 및 검증

자세한 절차는 [app/ARCHITECTURE.md](app/ARCHITECTURE.md) 참고.

```bash
node scripts/audit.mjs --strict-cycles
node scripts/validate.mjs 500
```

### 배포

`main` 브랜치에 push 하면 Vercel이 자동 배포합니다.

## 로드맵

- [x] 1~6학년 12개 학기 확장 및 학년 선택 UI
- [x] 선수학습 진단지 · 수준 진단지 (교사용 판정표·기록표)
- [x] 레이어·모듈 구조 정비 및 단일 렌더링 파이프라인
- [ ] 정답지 별도 페이지 출력

## 변경 이력

[CHANGELOG.md](CHANGELOG.md) 에서 확인.
