# Antipatterns & Troubleshooting Log (`ANTIPATTERNS.md`)

성공한 프롬프트보다 **AI나 구현 과정에서 발생한 실패 기록**이 재작업 비용을 가장 크게 줄입니다.  
작업 중 AI가 헛발질하거나 예상치 못한 버그를 겪을 때마다 아래 형식으로 기록하고, **동일 원인이 2회 이상 반복되면 `AGENTS.md`의 고정 규칙으로 승격**합니다.

---

## 기록 템플릿

```markdown
### [YYYY-MM-DD] 문제 요약
- **증상:** (화면/동작/빌드에서 무엇이 잘못되었는가)
- **원인:** (AI 프롬프트, 타입/상태 설계, API 제약 등 근본 원인)
- **해결책:** (적용한 코드 또는 프롬프트 수정 내용)
- **규칙 반영:** (AGENTS.md / SPEC.md 반영 여부)
```

---

## 누적 실패 기록

### [2026-12-16] API 응답 코드 블록 중간 잘림 및 에디터 자동 반영 실패
- **증상:** `Lv.1 입문` HTML 설계도 생성 시 응답이 CSS 속성 도중(`button { width: 100%; padding: 1`)에서 끊기고, 닫는 ```` ``` ````가 없어 코드 블록 UI 대신 일반 텍스트로 출력되며 에디터 자동 반영도 동작하지 않음.
- **원인:**
  1. `src/services/gemini.ts`의 `maxOutputTokens: 2048` 제한이 HTML/CSS/JS 설계도 길이에 비해 부족함.
  2. `FormattedContent` 파서 정규식이 닫는 ```` ``` ````가 있는 경우만 코드 블록으로 인식함.
  3. 긴 설계도 영역에 내부 스크롤이 없어 에디터와 미리보기가 화면 아래로 밀림.
- **해결책:**
  1. `fetchBlueprint`, `fetchCodeReview`의 `maxOutputTokens`를 `8192`로 상향.
  2. `splitFencedCodeBlocks` 정규식을 `(?:```|$)`로 보완해 미완성 코드 블록도 안전하게 추출·렌더링.
  3. `.rich-content--scrollable` 및 `.code-block-pre`에 `max-height` + 내부 스크롤 적용.
- **규칙 반영:** `SPEC.md` 4장·5장에 `maxOutputTokens: 8192` 및 미완성 펜스 방어 파싱 명세 반영.

### [2026-12-16] 사보타주 코드로 에디터 복귀 시 누적 코드 오염 위험
- **증상:** Step 3(`REVIEW`)에서 **버그 코드로 에디터 열기**를 제공하면서, 버그가 심어진 코드가 수정·재검증 없이 그대로 `accumulatedCode`에 덮어써질 위험이 발생함.
- **원인:** 제출된 정상 코드와 디버깅 연습용 사보타주 코드를 구분하지 않고 단일 `userCode` 상태만 사용하려 했기 때문.
- **해결책:** `App.tsx`에 `lastSubmittedCode` 상태를 분리해 `BUILD` → `REVIEW` 제출 시점의 검증된 코드만 기록하고, `handleCompleteMilestone`은 `lastSubmittedCode || userCode`를 `accumulatedCode`에 저장하도록 설계.
- **규칙 반영:** `AGENTS.md` 5장(고위험 Diff 검수 체크리스트) 및 `SPEC.md` 2장에 명시.

### [2026-12-16] 프롬프트 기반 JSON 응답 파싱 불안정
- **증상:** `fetchProjectPlan`에서 마일스톤을 JSON 배열로 요청할 때 텍스트 프롬프트만 사용하면 AI가 ```` ```json ```` 코드 펜스나 설명 문구를 섞어 `JSON.parse`가 실패할 수 있음.
- **원인:** 모델 출력 형식을 자연어 지시문으로만 제어하려 했음.
- **해결책:** `generationConfig`에 `responseMimeType: 'application/json'`과 `responseSchema`를 명시하고, `extractJsonArray` + `normalizeMilestones` 방어 파서를 추가.
- **규칙 반영:** `SPEC.md` 4.1절에 API 계약으로 고정.

### [2026-12-17] 규칙 문서와 실제 코드 간 불일치(Drift)
- **증상:** 앱은 4단계(`PLAN` → `GOAL` → `BUILD` → `REVIEW`)와 3단계 스캐폴딩으로 확장되었으나, 루트 `Gemini.md`가 초기 3단계 MVP 설명에 머물러 있고 `AGENTS.md`, `SPEC.md`, `ANTIPATTERNS.md`가 비어 있어 에이전트가 구버전 맥락을 읽을 위험이 있었음.
- **원인:** 기능 구현 후 문서를 동시에 동기화하는 프로세스가 없었음.
- **해결책:** `AGENTS.md`(규칙 정본), `SPEC.md`(시스템 SSOT), `ANTIPATTERNS.md`(실패 기록), `Gemini.md`(제품 의도·Gemini 전용)로 역할을 분리하고, 코드 변경 시 `SPEC.md` 동시 동기화를 필수 워크플로우로 지정.
- **규칙 반영:** `AGENTS.md` 1장·4장 및 `AI_DEV_MANUAL.md`에 반영.

### [2026-12-18] Lv.1 주석 기반 코드 조각 배치의 초보자 UX 장벽 및 AI 정답 번호 스포일러
- **증상:** `Lv.1 입문`에서 자유 텍스트 프롬프트로 파슨스 문제를 출제했을 때, AI가 본문 주석에 `/* 여기에 4번 조각 배치 */`처럼 정답 번호를 스포일러하고 HTML/CSS 은행을 쪼개며, 사용자가 주석 기호를 지우고 `Ctrl+X`로 붙여넣다 구문 오류를 내기 쉬움.
- **원인:** AI에게 UI 포장까지 텍스트 주석 형식으로 맡겼기 때문.
- **해결책:** AI는 `responseSchema`를 통해 `template`(`{{slot_id}}` 포함) + `slots` + `blocks` JSON만 생성하게 하고, 프론트엔드(`normalizeStructuredBlueprint`)에서 수신 직후 `blocks`를 **1회만 셔플 고정**한 뒤 `InteractiveWorkbench`가 듀오링고형 클릭 조립(`Lv.1`)·인라인 빈칸 입력(`Lv.2`)으로 포장. JSON 실패 시 자유 에디터(`textarea`) Fallback 적용.
- **규칙 반영:** `SPEC.md` 4.2절 및 5장에 반영.
