# Latias Project Constitution (`AGENTS.md`)

이 문서는 **Latias** 프로젝트에서 작업하는 모든 AI 에이전트와 개발자가 따라야 하는 공통 헌법입니다.

## 1. 문서 역할 및 단일 진실 공급원(SSOT)
- **`AGENTS.md` (본 문서):** 아키텍처 제약, 코딩 표준, 작업 명세 템플릿, 실행 워크플로우, 고위험 검수 기준.
- **`SPEC.md`:** 현재 구현된 시스템의 상태 머신, 데이터 스키마, API 계약, UI 컴포넌트 맵의 단일 진실 공급원(SSOT).
- **`ANTIPATTERNS.md`:** AI 오작동, 버그 원인, 트러블슈팅 및 재발 방지 규칙 기록.
- **`TASKS.md`:** 마감일, `P0`/`P1` 백로그, 완료 내역 및 내일 첫 작업(`Next`) Hand-off 관리.
- **`Gemini.md`:** Antigravity / Gemini 에이전트 전용 제품 맥락, 교육적 규칙, 응답 스타일 지침.

---

## 2. 기술 스택 및 절대 제약
- **Tech Stack:** React 19 + TypeScript + Vite 8 (순수 클라이언트 사이드).
- **백엔드/DB 금지:** 백엔드 서버, 외부 DB, 별도 인증 서버를 추가하지 않는다. 영속 데이터는 브라우저 `localStorage`만 사용한다.
- **AI 통합 (BYOK):** `src/services/gemini.ts`에서 `gemini-3.5-flash-lite` 엔드포인트로 직접 `fetch` 호출한다.
  - API 키(`apiKey`)는 절대 코드에 하드코딩하지 않으며 `localStorage` 등 영구 저장소에 저장하지 않고 React 메모리(`useState`)에만 유지한다.
- **최소 의존성:** 외부 UI 프레임워크, 상태 관리 라이브러리, 무거운 번들러/트랜스파일러를 임의로 설치하지 않는다.
- **엄격한 TypeScript:** `any` 사용 금지(`no any`). 모든 상태·API 응답·이벤트 페이로드에 명시적 타입을 사용한다.
- **단일 파일 누적 방식 유지:** 훈련 결과물은 단일 HTML/CSS/JS 코드 블록으로 누적되어야 하며, `CodePreview`(`<iframe>`)가 별도 번들링 없이 즉시 렌더링할 수 있어야 한다.
- **모듈화 기준:** 컴포넌트는 역할 단위로 분리하되 MVP 범위를 넘는 과도한 폴더 중첩을 피한다.

---

## 3. 작업 명세서(Task Spec) 6항목 템플릿
비사소한 기능 추가·수정 요청은 아래 6항목 단위로 명확히 정의한 뒤 진행한다.

```markdown
- 목표: (무엇을 왜 바꾸는가)
- 입력값: (사용자 입력, props, 상태 등)
- 출력값: (UI 변화, 반환 데이터, 저장 상태 등)
- 수정 대상 파일: (수정을 허용할 파일 목록)
- 예외 조건: (빈 입력, API 실패, 잘린 응답, 오용 방지 등)
- 완료 검증 기준: (예: npm run build 통과 및 특정 동작 확인)
```

---

## 4. 필수 에이전트 워크플로우
1. **Plan First:** 여러 파일을 수정하거나 의존성/구조를 변경할 때는 먼저 간단한 수정 계획을 공유하고 사용자 확인을 받은 뒤 진행한다.
2. **Scoped Edit:** 작업 명세에 명시된 파일 범위 내에서 최소 변경을 원칙으로 한다.
3. **Verify:** 코드 수정 후 반드시 `npm run build` (`tsc -b && vite build`)를 실행해 TypeScript 및 빌드 오류가 없음을 확인한다.
4. **Sync (`SPEC.md`):** 상태 머신, 데이터 스키마, API 계약, 컴포넌트 책임이 변경되면 같은 작업 단위에서 `SPEC.md`를 최신 상태로 동기화한다.
5. **Log (`ANTIPATTERNS.md`):** AI의 잘못된 가정, 프롬프트 오작동, 반복된 버그를 해결했다면 원인과 해결책을 `ANTIPATTERNS.md`에 기록한다.

---

## 5. 고위험 Diff 검수 체크리스트 (인간 통제 지점)
에이전트 작업 결과를 승인·머지하기 전 아래 4가지 고위험 지점을 우선 검수한다.
- [ ] **상태 머신 및 누적 코드 무결성:** `PLAN -> GOAL -> BUILD -> REVIEW` 전이 시 `accumulatedCode`가 사보타주(버그 심은) 코드로 오염되지 않고 검증된 사용자 코드(`lastSubmittedCode`)로만 갱신되는가?
- [ ] **API 키 보호:** `apiKey`가 `localStorage`, 콘솔 로그, 에러 메시지, 커밋 파일에 노출되지 않는가?
- [ ] **프리뷰 샌드박스 보안:** `CodePreview`의 `<iframe>`이 `sandbox="allow-scripts"` 격리 속성을 유지하고 `postMessage` 출처를 검증하는가?
- [ ] **교육적 규칙 준수:** `fetchBlueprint` 프롬프트가 Step 1(`GOAL` → `BUILD`)에서 완성된 정답 코드를 직접 출력하지 않도록 차단하고 있는가?
