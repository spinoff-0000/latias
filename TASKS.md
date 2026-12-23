# Latias Project Tasks (`TASKS.md`)

- **현재 브랜치:** `feat/interactive-scaffolding`
- **목표 릴리즈:** `Latias v2.0 — 인터랙티브 스캐폴딩 & 프로젝트 로드맵`
- **마감일:** `YYYY-MM-DD (직접 입력)`

---

## Next (다음 첫 작업 — 1개만 고정)
- [ ] `npm run dev`에서 실제 Gemini API 키로 `Lv.1`(클릭 블록 조립) · `Lv.2`(인라인 빈칸 입력) · `Lv.3`(명세 구현) · 사보타주 복귀(직접 편집 전환) · `localStorage` 복원 실사용 스모크 테스트 진행

---

## Backlog — P0 (필수 · 출시 전 완료)
- [ ] 인터랙티브 워크벤치(Lv.1/Lv.2/Lv.3) + 4단계 상태 머신 + 새로고침 복원 실사용 스모크 테스트 (`npm run dev`)
- [ ] `feat/interactive-scaffolding` 변경분 커밋·PR 및 `main` Squash Merge
- [ ] `README.md` 포트폴리오 소개(v1.0 → v2.0 진화, 3단계 스캐폴딩, 실행/배포 방법) 작성 및 프로덕션 배포 확인

---

## Backlog — P1 (선택 · P0 완료 후 착수)
- [ ] `npm run lint` (`oxlint`) 실행 및 경고 정리
- [ ] `PLAN` 단계에서 단일 기능 드릴 모드 vs 프로젝트 로드맵 모드 전환 옵션 검토
- [ ] 최종 완성 코드 복사 및 단일 HTML 파일 다운로드 버튼 추가

---

## Done
- [x] 다크 모드 개발자 툴 UI 리팩토링 및 Step 2·3 코드 블록 가독성 개선
- [x] 컴포넌트 아키텍처 분리 (`Header`, `GoalStep`, `BuildStep`, `ReviewStep`, `FormattedContent`) 및 `CodePreview` 샌드박스 구현
- [x] API 응답 잘림 수정 (`maxOutputTokens: 8192`, 미완성 코드 펜스 방어 파싱, 내부 스크롤)
- [x] Step 0(`PLAN`) 마일스톤 로드맵, `localStorage` 세션 영속성, 증분 설계도 컨텍스트 체이닝 구현
- [x] `fetchBlueprint` 난이도별 3단계 스캐폴딩(파슨스 문제 / 클로즈 테스트 / 명세 구현) 고도화
- [x] AI 협업 문서 시스템(`AGENTS.md`, `Gemini.md`, `SPEC.md`, `ANTIPATTERNS.md`, `AI_DEV_MANUAL.md`, `TASKS.md`) 구축 및 `feat/project-roadmap` PR #3 `main` 머지
- [x] `Lv.1`(듀오링고형 클릭 블록 조립) · `Lv.2`(인라인 빈칸 입력) 구조화 JSON + `InteractiveWorkbench` 구현 (1회 셔플 고정 및 Fallback 포함)
