import type { Difficulty, ProjectSession } from '../types/training';

interface PlanStepProps {
  apiKey: string;
  onApiKeyChange: (value: string) => void;
  projectGoal: string;
  onProjectGoalChange: (value: string) => void;
  difficulty: Difficulty;
  onDifficultyChange: (value: Difficulty) => void;
  session: ProjectSession | null;
  loading: boolean;
  onCreatePlan: () => void;
  onSelectMilestone: (index: number) => void;
  onProceedToGoal: () => void;
  onResetProject: () => void;
}

export function PlanStep({
  apiKey,
  onApiKeyChange,
  projectGoal,
  onProjectGoalChange,
  difficulty,
  onDifficultyChange,
  session,
  loading,
  onCreatePlan,
  onSelectMilestone,
  onProceedToGoal,
  onResetProject,
}: PlanStepProps) {
  if (!session) {
    return (
      <section>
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

        <div className="panel">
          <div className="section-header">
            <h2 className="section-title">0. 어떤 미니 프로젝트를 완성해 볼까요?</h2>
          </div>

          <div className="field-row">
            <label htmlFor="plan-difficulty-select" className="field-label">
              난이도 선택
            </label>
            <select
              id="plan-difficulty-select"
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
              placeholder="예: 나만의 투두리스트 웹앱 만들기 (단일 HTML/CSS/JS)"
              value={projectGoal}
              onChange={(e) => onProjectGoalChange(e.target.value)}
            />
          </div>

          <div className="actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={onCreatePlan}
              disabled={loading}
            >
              {loading ? '프로젝트 로드맵 생성 중...' : '프로젝트 마스터 플랜 생성'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const completedCount = session.milestones.filter((m) => m.completed).length;
  const totalCount = session.milestones.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const allCompleted = totalCount > 0 && completedCount === totalCount;
  const activeMilestone = session.milestones[session.currentStepIndex];

  return (
    <section>
      <div className="panel panel--subtle">
        <div className="field-group">
          <label htmlFor="gemini-api-key" className="field-label">
            Gemini API Key (새로고침 시 재입력 필요 · 메모리에만 유지)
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

      <div className="panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">{session.projectTitle}</h2>
            <p className="roadmap-meta">
              진행률 {completedCount} / {totalCount} ({progressPercent}%)
              {session.accumulatedCode.trim()
                ? ` · 누적 코드 ${session.accumulatedCode.split('\n').length}줄 저장됨`
                : ' · 아직 누적된 코드 없음'}
            </p>
          </div>
          <div className="roadmap-badges">
            <span className="badge">{session.difficulty}</span>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={onResetProject}
            >
              새 프로젝트 시작
            </button>
          </div>
        </div>

        <div className="progress-track" aria-label="프로젝트 진행률">
          <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>

        <div className="milestone-list">
          {session.milestones.map((milestone, idx) => {
            const isActive = idx === session.currentStepIndex;
            const itemClass = isActive
              ? 'milestone-card milestone-card--active'
              : milestone.completed
                ? 'milestone-card milestone-card--done'
                : 'milestone-card';

            return (
              <button
                key={milestone.id}
                type="button"
                className={itemClass}
                onClick={() => onSelectMilestone(idx)}
              >
                <div className="milestone-card-header">
                  <span className="milestone-title">{milestone.title}</span>
                  <span
                    className={
                      milestone.completed
                        ? 'milestone-status milestone-status--done'
                        : isActive
                          ? 'milestone-status milestone-status--active'
                          : 'milestone-status'
                    }
                  >
                    {milestone.completed ? '완료됨' : isActive ? '현재 단계' : '대기 중'}
                  </span>
                </div>
                <p className="milestone-desc">{milestone.description}</p>
              </button>
            );
          })}
        </div>

        <div className="actions">
          {allCompleted ? (
            <button type="button" className="btn btn--primary" onClick={onResetProject}>
              프로젝트 완주! 새 프로젝트 시작하기
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={onProceedToGoal}>
              {activeMilestone
                ? `현재 마일스톤(${activeMilestone.id}단계) 설계도 단계로 이동`
                : '설계도 단계로 이동'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
