# Latias System Specification (`SPEC.md`)

> 이 문서는 **Latias**의 현재 구현 상태에 대한 단일 진실 공급원(SSOT)입니다.  
> 기능·상태·스키마·API 계약이 변경되면 코드 수정과 함께 이 문서를 동기화합니다.

---

## 1. 시스템 개요 및 기술 스택
- **구조:** 백엔드/외부 DB 없는 순수 클라이언트 사이드 SPA
- **스택:** React 19 (`^19.3.1`), TypeScript (`~7.0.2`), Vite 8 (`^8.4.0`), 순수 CSS (`src/index.css`, `src/App.css`)
- **AI 연동:** Google Gemini REST API (`gemini-3.5-flash-lite`) 직접 `fetch` 호출 (BYOK)
- **NPM 스크립트 (`package.json`):**
  - `npm run dev`: Vite 개발 서버 실행
  - `npm run build`: `tsc -b && vite build` (타입 체크 + 프로덕션 번들)
  - `npm run lint`: `oxlint` 실행
  - `npm run preview`: 빌드 결과 로컬 프리뷰

---

## 2. 4단계 상태 머신 (`PLAN` → `GOAL` → `BUILD` → `REVIEW`)

| 단계 (`Step`) | 화면/역할 | 주요 입력 및 액션 | 다음 전이 및 상태 변화 |
| :--- | :--- | :--- | :--- |
| **`PLAN`** (Step 0) | 프로젝트 마스터 플랜 및 마일스톤 로드맵 보드 | - 세션 없음: `apiKey`, `difficulty`, `projectGoal` 입력 후 로드맵 생성<br>- 세션 있음: 마일스톤 선택, 진행률 확인, 새 프로젝트 초기화 | - `fetchProjectPlan` 성공 시 `ProjectSession` 생성 및 `localStorage` 저장<br>- 마일스톤 선택 후 `GOAL`로 이동 |
| **`GOAL`** (Step 1) | 현재 마일스톤 목표 확인 및 설계도 요청 | - `apiKey`(미입력 시), `difficulty`, `goal` 확인/수정<br>- 로드맵 복귀(`PLAN`) 또는 설계도 받기 | - `fetchBlueprint(..., accumulatedCode)` 호출 후 `BUILD`로 전환<br>- `accumulatedCode`가 있으면 에디터에 로드, 없고 첫 코드 블록이 있으면 뼈대 코드 자동 반영 |
| **`BUILD`** (Step 2) | 설계도 확인, 코드 작성, 실시간 프리뷰 | - 설계도 코드 블록 **에디터에 적용**<br>- `userCode` 편집 및 `CodePreview` 실시간 확인<br>- 이전(`GOAL`) 또는 코드 제출 | - `fetchCodeReview` 호출 성공 시 `lastSubmittedCode`에 현재 `userCode` 기록 후 `REVIEW`로 전환 |
| **`REVIEW`** (Step 3) | 실무 코드 리뷰 및 돌발 버그 미션(Sabotage) | - 리뷰 및 사보타주 코드 확인/실행<br>- 내 코드로 에디터 복귀 / 버그 코드로 에디터 열기<br>- **마일스톤 완료** | - **마일스톤 완료** 시 `lastSubmittedCode \|\| userCode`를 `accumulatedCode`에 저장, 해당 마일스톤 `completed = true`, `currentStepIndex` 증가 후 `PLAN`으로 전환 |

### 누적 코드 오염 방지 규칙
- `REVIEW` 단계에서 **버그 코드로 에디터 열기**를 누르면 `userCode`에는 사보타주 코드가 들어가고 `BUILD` 단계로 돌아간다.
- `handleCompleteMilestone`은 `lastSubmittedCode || userCode`를 `accumulatedCode`에 저장하며, 사보타주 코드를 수정한 뒤 다시 `handleSubmitCode`를 통과해야 `lastSubmittedCode`가 갱신된다.

---

## 3. 데이터 스키마 및 영속성 (`src/types/training.ts`)

```ts
export type Difficulty = 'Lv.1 입문' | 'Lv.2 중급' | 'Lv.3 고급';
export type Step = 'PLAN' | 'GOAL' | 'BUILD' | 'REVIEW';

export interface Milestone {
  id: number;
  title: string;
  description: string;
  completed: boolean;
}

export interface ProjectSession {
  projectTitle: string;
  difficulty: Difficulty;
  milestones: Milestone[];
  currentStepIndex: number;
  accumulatedCode: string;
}

export type BlueprintMode = 'parsons' | 'cloze';

export interface BlueprintSlot {
  id: string;
  hint: string;
}

export interface CodeBlockItem {
  id: string;
  code: string;
}

export interface StructuredBlueprint {
  mode: BlueprintMode;
  summary: string;
  template: string;
  slots: BlueprintSlot[];
  blocks: CodeBlockItem[];
}

export interface BlueprintResult {
  rawText: string;
  structured: StructuredBlueprint | null;
}
```

- **브라우저 저장소 (`localStorage`):**
  - 키: `latias_project_session_v1`
  - `session` 상태 변경 시 자동 직렬화 저장, 초기화(`handleResetProject`) 시 제거.
  - 앱 초기 마운트 시 `loadSavedSession()`으로 스키마 유효성 검증 후 복원 (`currentStepIndex` 범위 보정 포함).
  - **`apiKey`는 `localStorage`에 절대 저장하지 않으며 React 메모리 상태에만 유지한다.** (새로고침 시 재입력 필요)

---

## 4. Gemini API 계약 (`src/services/gemini.ts`)
- 엔드포인트: `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent`

### 4.1 `fetchProjectPlan(projectGoal, difficulty, apiKey): Promise<Milestone[]>`
- `generationConfig`: `maxOutputTokens: 4096`, `responseMimeType: 'application/json'`, `responseSchema` (객체 `{ id, title, description }` 배열 강제).
- 단일 HTML/CSS/JS 파일로 점진적 확장이 가능한 3~4단계 마일스톤 반환. `normalizeMilestones`에서 최대 4개까지 정규화(`completed: false`).

### 4.2 `fetchBlueprint(apiKey, goal, difficulty, accumulatedCode = ''): Promise<BlueprintResult>`
- **교육적 제약:** 완성된 정답 코드 출력 금지.
- **난이도별 3단계 스캐폴딩:**
  - `Lv.1 입문` (`parsons`): `responseMimeType: 'application/json'` + `responseSchema`로 `{ summary, template, slots, blocks }` 수신. `template`의 4~8곳에 `{{slot_id}}` 배치, `slots`에 정답 번호/코드 없는 역할 힌트만 작성, `blocks`는 `normalizeStructuredBlueprint`에서 **수신 직후 1회 Fisher-Yates 셔플(`shuffleOnce`) 고정**.
  - `Lv.2 중급` (`cloze`): 동일 JSON 스키마(`blocks: []`)로 핵심 키워드·속성값·메서드·조건식 4~8곳만 `{{slot_id}}` 플레이스홀더로 비운 `template`과 짧은 문맥 힌트(`slots`) 반환.
  - `Lv.3 고급`: 기존 텍스트 프롬프트(`maxOutputTokens: 8192`)로 동작 원리·입출력·예외 처리 명세만 반환 (`structured: null`).
- **Fallback 안전장치:** `Lv.1`/`Lv.2`에서 JSON 파싱 실패 또는 유효한 `{{slot_id}}`/블록 누락 시 예외를 던지지 않고 `{ rawText, structured: null }`로 반환해 기존 자유 에디터(`textarea`) + `FormattedContent`로 자동 Fallback.
- **증분 설계(Incremental):** `accumulatedCode`가 비어 있지 않으면 프롬프트에 기존 코드를 포함해 기존 구조를 유지하면서 신규 기능 영역에만 `{{slot_n}}` 또는 증분 명세를 추가하도록 지시.
- **`assembleTemplateCode(template, slotValues)`:** `{{slot_id}}`를 사용자 입력/조각 값으로 치환해 `CodePreview`용 단일 HTML/CSS/JS 코드를 생성.

### 4.3 `fetchCodeReview(apiKey, goal, difficulty, userCode): Promise<string>`
- `generationConfig`: `maxOutputTokens: 8192`.
- 두 섹션 출력 강제: `[1. 실무 코드 리뷰]` (목표 달성 여부 및 엣지 케이스 2~3줄 지적) + `[2. 돌발 버그 미션 (Sabotage)]` (제출 코드 기반 치명적 버그/오타 1개 삽입 코드 블록 제시, 정답 위치 비공개).

---

## 5. UI 컴포넌트 맵 (`src/`)
- **`src/App.tsx`**: `session`, `step`, `apiKey`, `goal`, `userCode`, `lastSubmittedCode`, `blueprint`, `structuredBlueprint`, `slotValues`, `slotBlockMap`, `editorMode`, `reviewResult`, `loading` 상태 관리 및 `localStorage` 동기화. 사보타주 복귀(`handleOpenCodeInEditor`) 시 `editorMode`를 `'raw'`로 자동 전환.
- **`src/components/Header.tsx`**: 브랜드 헤더 및 4단계 스텝 인디케이터 (`0. PLAN / 1. GOAL / 2. BUILD / 3. REVIEW`).
- **`src/components/PlanStep.tsx`**: 프로젝트 생성 폼(세션 없음) / 로드맵 보드, 진행률 바, 마일스톤 카드 선택, 초기화(세션 있음).
- **`src/components/GoalStep.tsx`**: 마일스톤 목표 확인/편집, 난이도 선택, 누적 코드 기반 증분 설계 배지, 로드맵 복귀.
- **`src/components/BuildStep.tsx`**: 설계도(`summary` 또는 `FormattedContent`) + 에디터 모드 전환 탭(`블록 조립/빈칸 채우기 모드` ↔ `직접 코드 편집`) + `InteractiveWorkbench` / `textarea` + `CodePreview` 분할 워크벤치(`workbench-grid`).
- **`src/components/InteractiveWorkbench.tsx`**:
  - `parsons` 모드(`Lv.1`): 1회 셔플 고정된 조각 칩 은행 클릭 배치, 활성 슬롯 자동 이동, 채워진 슬롯 클릭 시 은행 반환, 초기화.
  - `cloze` 모드(`Lv.2`): 코드 내 `{{slot_id}}` 위치에 인라인 `<input>` 빈칸 렌더링 및 실시간 `userCode`·`CodePreview` 반영.
- **`src/components/ReviewStep.tsx`**: 리뷰/사보타주 본문(`FormattedContent`) + 사보타주 코드 전용 `CodePreview` 패널 + 에디터 복귀/마일스톤 완료 액션.
- **`src/components/CodePreview.tsx`**:
  - `<iframe sandbox="allow-scripts" srcDoc={...} />` 격리 실행 (450ms 디바운스 자동 실행 + 수동 **다시 실행**).
  - HTML/CSS/JS 입력은 직접 렌더링하고, 순수 JS 입력은 다크 HTML 셸에 `<script>`로 래핑해 실행(`</script>` 이스케이프 처리).
  - `console.log`/`warn`/`error`, `error`, `unhandledrejection`을 `window.parent.postMessage`(`source: 'latias-preview'`, `runId` 및 `event.source` 검증)로 수신해 하단 콘솔에 출력.
- **`src/components/FormattedContent.tsx`**:
  - `splitFencedCodeBlocks`: 닫는 ```` ``` ````가 누락된 미완성 코드 블록(`(?:```|$)`)까지 안전하게 분리.
  - `extractCodeBlock(raw, preferLast)`: 설계도 첫 코드 블록 또는 리뷰 마지막(사보타주) 코드 블록 추출.
  - `scrollable` 옵션으로 긴 응답에 내부 스크롤(`.rich-content--scrollable`, `.code-block-pre`) 적용 및 **에디터에 적용** 버튼 지원.

---

## 6. 비기능 제약 (MVP 방어선)
- **단일 파일 누적 방식 고수:** 멀티 파일 번들링/웹컨테이너를 도입하지 않고 단일 HTML/CSS/JS 코드 블록 누적으로 `CodePreview` 동작을 보장한다.
- **최소 의존성 및 순수 CSS:** 다크 모드 개발자 툴 UI 토큰(`src/index.css`)과 레이아웃 스타일(`src/App.css`)만 사용한다.
