import type { Difficulty } from '../types/training';

interface GoalStepProps {
  apiKey: string;
  onApiKeyChange: (value: string) => void;
  goal: string;
  onGoalChange: (value: string) => void;
  difficulty: Difficulty;
  onDifficultyChange: (value: Difficulty) => void;
  milestoneTitle?: string;
  hasAccumulatedCode: boolean;
  loading: boolean;
  onBackToPlan: () => void;
  onGenerateBlueprint: () => void;
}

export function GoalStep({
  apiKey,
  onApiKeyChange,
  goal,
  onGoalChange,
  difficulty,
  onDifficultyChange,
  milestoneTitle,
  hasAccumulatedCode,
  loading,
  onBackToPlan,
  onGenerateBlueprint,
}: GoalStepProps) {
  return (
    <section>
      {!apiKey.trim() && (
        <div className="panel panel--subtle">
          <div className="field-group">
            <label htmlFor="gemini-api-key" className="field-label">
              Gemini API Key (브라우저 메모리에만 임시 유지됨)
            </label>
            <input
              id="gemini-api-key"
              type="password"
              className="input"
              placeholder="무료 API 키 입력"
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
            />
          </div>
        </div>
      )}

      <div className="panel">
        <div className="section-header">
          <h2 className="section-title">
            1. {milestoneTitle ? `${milestoneTitle}` : '이번 단계 구현 목표 확인'}
          </h2>
          {hasAccumulatedCode && <span className="badge">누적 코드 기반 증분 설계</span>}
        </div>

        <div className="field-row">
          <label htmlFor="difficulty-select" className="field-label">
            난이도 선택
          </label>
          <select
            id="difficulty-select"
            className="select"
            value={difficulty}
            onChange={(e) => onDifficultyChange(e.target.value as Difficulty)}
          >
            <option value="Lv.1 입문">Lv.1 입문 (빈칸 뚫기)</option>
            <option value="Lv.2 중급">Lv.2 중급 (주석 가이드)</option>
            <option value="Lv.3 고급">Lv.3 고급 (논리 명세서)</option>
          </select>
        </div>

        <div className="field-group">
          <textarea
            rows={4}
            className="textarea"
            placeholder="예: 이메일 형식과 비밀번호 6자 이상을 검증하는 함수 만들기"
            value={goal}
            onChange={(e) => onGoalChange(e.target.value)}
          />
        </div>

        <div className="actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onBackToPlan}
            disabled={loading}
          >
            로드맵으로 돌아가기
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onGenerateBlueprint}
            disabled={loading}
          >
            {loading ? '설계도 생성 중...' : '설계도 받기 (정답 코드 차단)'}
          </button>
        </div>
      </div>
    </section>
  );
}
