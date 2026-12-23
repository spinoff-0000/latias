import { useState } from 'react';
import type { Difficulty, StructuredBlueprint } from '../types/training';
import { CodePreview } from './CodePreview';
import { FormattedContent } from './FormattedContent';
import { InteractiveWorkbench } from './InteractiveWorkbench';

interface BuildStepProps {
  difficulty: Difficulty;
  goal: string;
  blueprint: string;
  structuredBlueprint: StructuredBlueprint | null;
  slotValues: Record<string, string>;
  slotBlockMap: Record<string, string>;
  editorMode: 'interactive' | 'raw';
  onEditorModeChange: (mode: 'interactive' | 'raw') => void;
  onSlotChange: (
    nextSlotValues: Record<string, string>,
    nextSlotBlockMap: Record<string, string>,
  ) => void;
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
  structuredBlueprint,
  slotValues,
  slotBlockMap,
  editorMode,
  onEditorModeChange,
  onSlotChange,
  userCode,
  onUserCodeChange,
  loading,
  onBack,
  onSubmitCode,
}: BuildStepProps) {
  const [showPreview, setShowPreview] = useState(true);
  const [blueprintCollapsed, setBlueprintCollapsed] = useState(false);

  const isInteractive = Boolean(structuredBlueprint && editorMode === 'interactive');
  const interactiveLabel =
    structuredBlueprint?.mode === 'parsons' ? '블록 조립 모드' : '빈칸 채우기 모드';

  return (
    <section>
      <div className="panel">
        <div className={blueprintCollapsed ? 'section-header section-header--compact' : 'section-header'}>
          <h2 className="section-title">2. 설계도 확인 및 직접 구현</h2>
          <div className="section-header-actions">
            <span className="badge">{difficulty}</span>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setBlueprintCollapsed((prev) => !prev)}
            >
              {blueprintCollapsed ? '설계도 펼치기' : '설계도 접기'}
            </button>
          </div>
        </div>

        {!blueprintCollapsed && (
          <>
            <div className="goal-banner">
              <span className="goal-banner-label">[미션 목표]</span>
              <span className="goal-banner-text">{goal}</span>
            </div>

            {structuredBlueprint ? (
              <p className="rich-paragraph">{structuredBlueprint.summary}</p>
            ) : (
              <FormattedContent content={blueprint} onApplyCode={onUserCodeChange} scrollable />
            )}
          </>
        )}
      </div>

      <div className="panel">
        <div className="section-header">
          <div className="workbench-header-left">
            <label htmlFor="user-code-editor" className="field-label">
              직접 코드 작성
            </label>
            {structuredBlueprint && (
              <div className="mode-tabs" role="tablist" aria-label="에디터 모드">
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === 'interactive'}
                  className={
                    editorMode === 'interactive' ? 'mode-tab mode-tab--active' : 'mode-tab'
                  }
                  onClick={() => onEditorModeChange('interactive')}
                >
                  {interactiveLabel}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === 'raw'}
                  className={editorMode === 'raw' ? 'mode-tab mode-tab--active' : 'mode-tab'}
                  onClick={() => onEditorModeChange('raw')}
                >
                  직접 코드 편집
                </button>
              </div>
            )}
          </div>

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
            {isInteractive && structuredBlueprint ? (
              <InteractiveWorkbench
                blueprint={structuredBlueprint}
                slotValues={slotValues}
                slotBlockMap={slotBlockMap}
                onSlotChange={onSlotChange}
              />
            ) : (
              <textarea
                id="user-code-editor"
                rows={16}
                className="textarea textarea--code"
                placeholder="// 여기에 직접 코드를 작성하세요..."
                value={userCode}
                onChange={(e) => onUserCodeChange(e.target.value)}
              />
            )}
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
