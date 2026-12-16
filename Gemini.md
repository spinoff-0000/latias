# Latias Project Agent Rules

## 1. Core Architecture & Constraints
- **Tech Stack:** React, TypeScript, Vite (No backend server, pure client-side).
- **AI Integration:** Use `fetch` directly against `gemini-3.5-flash-lite` with BYOK (Bring Your Own Key). Never hardcode API keys.
- **Pedagogical Rule:** Never let the AI output full solution code in Step 1 (Blueprint). Always enforce the 3-step state machine (`GOAL` -> `BUILD` -> `REVIEW`).

## 2. Coding & Performance Standards
- Keep dependencies minimal. Do not install heavy UI libraries unless explicitly requested.
- Maintain strict TypeScript types (`no any`).
- Keep components modular, but avoid over-engineering folder structures for this MVP.

## 3. Agent Workflow (Mandatory)
- **Plan First:** Before modifying multiple files or adding dependencies, briefly outline the plan and wait for confirmation.
- **Verify:** After editing code, run `npm run build` (or type-check) to ensure zero TypeScript or build errors before finishing.

# Project Context & Intent: Latias (라티아스)

## 1. Product Purpose (왜 만드는가?)
- **Core Concept:** AI 코드 복붙 의존성을 방지하는 능동형 코딩 훈련 서비스.
- **3-Step Loop:**
  1. `GOAL`: 사용자가 구현 목표와 난이도(Lv.1~3)를 입력하면, AI가 정답 코드가 아닌 '설계도/빈칸/명세서'만 제공.
  2. `BUILD`: 사용자가 설계도를 보고 에디터에 직접 코드를 구현.
  3. `REVIEW`: AI가 실무 관점 코드 리뷰를 수행하고, 제출 코드에 의도적 버그 1개를 심은 '돌발 버그 미션(Sabotage)'을 출제.

## 2. Portfolio & Sprint Constraints (개발 기조)
- **Goal:** 빠른 실전 배포를 목표로 하는 1주 스프린트 MVP 포트폴리오 프로젝트.
- **Architecture:** 순수 클라이언트 사이드(React + TypeScript + Vite) + BYOK(`gemini-3.5-flash-lite` 직접 `fetch`). 백엔드 서버나 DB를 추가하지 않는다.
- **Communication Style:** 불필요한 인사말이나 미사여구 없이 팩트와 코드 변경 내역 위주로 간결하게 응답한다.


현재 상태와 목표 (What): 어떤 화면/기능을 바꿀 것인지 한 줄로 명시

건드릴 파일 제한 (Where): 수정 범위를 특정 파일로 한정 (에이전트 폭주 방지)

완료 조건 (Verify): 빌드가 통과하거나 특정 동작이 되어야 끝난다는 기준 제시