# Latias Project Agent Rules (`Gemini.md`)

> **문서 참조 체계:**
> - 공통 개발 규칙, 기술 제약, 작업 워크플로우, 고위험 검수 기준은 [AGENTS.md](file:///e:/prjct/latias/AGENTS.md)를 정본(SSOT)으로 따른다.
> - 현재 시스템 상태 머신, 데이터 스키마, API 계약, 컴포넌트 구조는 [SPEC.md](file:///e:/prjct/latias/SPEC.md)를 참조한다.
> - AI 오작동 및 트러블슈팅 누적 기록은 [ANTIPATTERNS.md](file:///e:/prjct/latias/ANTIPATTERNS.md)를 참조한다.

---

## 1. Product Purpose & Pedagogical Rules (라티아스 핵심 의도)
- **Core Concept:** AI 코드 복붙 의존성을 방지하는 능동형 코딩 훈련 워크벤치.
- **4-Step Loop (`PLAN` → `GOAL` → `BUILD` → `REVIEW`):**
  - `PLAN` (Step 0): 사용자가 프로젝트 주제를 입력하면 3~4단계 마일스톤 로드맵을 생성하고 `localStorage`에 누적 세션을 관리한다.
  - `GOAL` (Step 1): 현재 마일스톤 목표와 이전 `accumulatedCode`를 기반으로 **완성 정답 코드가 아닌** 증분 설계도/스캐폴딩만 생성한다.
  - `BUILD` (Step 2): 사용자가 누적 코드 기반 에디터에 직접 코드를 구현하고 `CodePreview`(`<iframe>`)로 실시간 실행 결과를 확인한다.
  - `REVIEW` (Step 3): 실무 관점 코드 리뷰와 의도적 버그 1개를 심은 **돌발 버그 미션(Sabotage)**을 출제하고, 완료 시 검증된 코드를 `accumulatedCode`에 누적 저장한 뒤 다음 마일스톤으로 전환한다.
- **난이도별 3단계 스캐폴딩 원칙:**
  - `Lv.1 입문`: 파슨스 문제(Parsons Problem — 최상단 `[코드 조각 은행]` 무작위 제공 + 배치 위치 주석).
  - `Lv.2 중급`: 클로즈 테스트(Cloze Test — 뼈대 제공 + 핵심 키워드/조건식만 `/* ___ */` 빈칸 처리).
  - `Lv.3 고급`: 명세 기반 구현(Spec-driven — 코드 조각 없이 동작 원리·입출력·예외 명세만 제시).
- **Pedagogical Guardrail:** Step 1(`fetchBlueprint`)에서 완성된 정답 코드를 절대 출력하지 않는다.

---

## 2. Gemini API & Communication Rules
- **AI Integration:** `src/services/gemini.ts`에서 `gemini-3.5-flash-lite` 직접 `fetch` 호출 (BYOK, API 키는 브라우저 메모리 전용).
- **Portfolio / MVP 기조:** 빠른 실전 배포를 목표로 하는 순수 클라이언트 사이드 프로젝트로, 과도한 엔지니어링을 지양한다.
- **Communication Style:** 불필요한 인사말이나 미사여구 없이 팩트, 코드 변경 내역, 검증 결과 위주로 간결하게 응답한다.
- **작업 지시 권장 포맷:**
  - **현재 상태와 목표 (What):** 어떤 화면/기능을 바꿀 것인지 한 줄로 명시
  - **건드릴 파일 제한 (Where):** 수정 범위를 특정 파일로 한정
  - **완료 조건 (Verify):** 빌드 통과 또는 동작 검증 기준 제시
