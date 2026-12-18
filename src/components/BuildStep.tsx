import { useState } from 'react';
import type { Difficulty } from '../types/training';
import { CodePreview } from './CodePreview';
import { FormattedContent } from './FormattedContent';

interface BuildStepProps {
  difficulty: Difficulty;
  goal: string;
  blueprint: string;
  userCode: string;
  onUserCodeChange: (value: string) => void;
  loading: boolean;
  onBack: () => void;
  onSubmitCode: () => void;
}

export function BuildStep({
  difficulty,
  goal,
  blueprint,
  userCode,
  onUserCodeChange,
  loading,
  onBack,
  onSubmitCode,
}: BuildStepProps) {
  const [showPreview, setShowPreview] = useState(true);

  return (
    <section>
      <div className="panel">
        <div className="section-header">
          <h2 className="section-title">2. 설계도 확인 및 직접 구현</h2>
          <span className="badge">{difficulty}</span>
        </div>

        <div className="goal-banner">
          <span className="goal-banner-label">[미션 목표]</span>
          <span className="goal-banner-text">{goal}</span>
        </div>

        <FormattedContent content={blueprint} onApplyCode={onUserCodeChange} scrollable />
      </div>

      <div className="panel">
        <div className="section-header">
          <label htmlFor="user-code-editor" className="field-label">
            직접 코드 작성
          </label>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => setShowPreview((prev) => !prev)}
          >
            {showPreview ? '미리보기 숨기기' : '미리보기 열기'}
          </button>
        </div>

        <div className={showPreview ? 'workbench-grid' : 'workbench-single'}>
          <div className="editor-pane">
            <textarea
              id="user-code-editor"
              rows={16}
              className="textarea textarea--code"
              placeholder="// 여기에 직접 코드를 작성하세요..."
              value={userCode}
              onChange={(e) => onUserCodeChange(e.target.value)}
            />
          </div>

          {showPreview && <CodePreview code={userCode} />}
        </div>

        <div className="actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onBack}
            disabled={loading}
          >
            이전으로
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onSubmitCode}
            disabled={loading}
          >
            {loading ? '코드 분석 및 버그 생성 중...' : '코드 제출 및 리뷰 받기'}
          </button>
        </div>
      </div>
    </section>
  );
}
