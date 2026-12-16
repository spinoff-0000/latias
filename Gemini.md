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




현재 상태와 목표 (What): 어떤 화면/기능을 바꿀 것인지 한 줄로 명시

건드릴 파일 제한 (Where): 수정 범위를 특정 파일로 한정 (에이전트 폭주 방지)

완료 조건 (Verify): 빌드가 통과하거나 특정 동작이 되어야 끝난다는 기준 제시