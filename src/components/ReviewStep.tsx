import type { Difficulty } from '../types/training';
import { CodePreview } from './CodePreview';
import { extractCodeBlock, FormattedContent } from './FormattedContent';

interface ReviewStepProps {
  difficulty: Difficulty;
  reviewResult: string;
  isLastMilestone: boolean;
  onBackToEditor: () => void;
  onOpenCodeInEditor: (code: string) => void;
  onCompleteMilestone: () => void;
}

export function ReviewStep({
  difficulty,
  reviewResult,
  isLastMilestone,
  onBackToEditor,
  onOpenCodeInEditor,
  onCompleteMilestone,
}: ReviewStepProps) {
  const sabotageCode = extractCodeBlock(reviewResult, true);

  return (
    <section>
      <div className="panel">
        <div className="section-header">
          <h2 className="section-title">3. 코드 리뷰 & 돌발 버그 미션</h2>
          <span className="badge">{difficulty}</span>
        </div>

        <FormattedContent
          content={reviewResult}
          onApplyCode={onOpenCodeInEditor}
          scrollable
        />
      </div>

      {sabotageCode && (
        <div className="panel">
          <div className="section-header">
            <h3 className="section-title">돌발 버그 코드 실행 미리보기</h3>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => onOpenCodeInEditor(sabotageCode)}
            >
              버그 코드로 에디터 열기
            </button>
          </div>
          <CodePreview code={sabotageCode} />
        </div>
      )}

      <div className="actions">
        <button type="button" className="btn btn--secondary" onClick={onBackToEditor}>
          내 코드로 에디터 돌아가기
        </button>
        {sabotageCode && (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => onOpenCodeInEditor(sabotageCode)}
          >
            버그 코드로 에디터 열기
          </button>
        )}
        <button type="button" className="btn btn--primary" onClick={onCompleteMilestone}>
          {isLastMilestone
            ? '마일스톤 완료 (최종 코드 저장)'
            : '마일스톤 완료 (다음 단계로)'}
        </button>
      </div>
    </section>
  );
}
