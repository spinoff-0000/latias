import { useEffect, useState } from 'react';
import { BuildStep } from './components/BuildStep';
import { extractCodeBlock } from './components/FormattedContent';
import { GoalStep } from './components/GoalStep';
import { Header } from './components/Header';
import { PlanStep } from './components/PlanStep';
import { ReviewStep } from './components/ReviewStep';
import {
  assembleTemplateCode,
  fetchBlueprint,
  fetchCodeReview,
  fetchProjectPlan,
} from './services/gemini';
import type {
  Difficulty,
  Milestone,
  ProjectSession,
  Step,
  StructuredBlueprint,
} from './types/training';
import './App.css';

const STORAGE_KEY = 'latias_project_session_v1';

function formatMilestoneGoal(milestone: Milestone | undefined): string {
  if (!milestone) return '';
  return `${milestone.title}\n${milestone.description}`;
}

function loadSavedSession(): ProjectSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Partial<ProjectSession>;
    if (
      typeof record.projectTitle !== 'string' ||
      !Array.isArray(record.milestones) ||
      typeof record.currentStepIndex !== 'number' ||
      typeof record.accumulatedCode !== 'string'
    ) {
      return null;
    }
    return {
      projectTitle: record.projectTitle,
      difficulty: record.difficulty ?? 'Lv.2 중급',
      milestones: record.milestones,
      currentStepIndex: Math.max(
        0,
        Math.min(record.currentStepIndex, Math.max(0, record.milestones.length - 1)),
      ),
      accumulatedCode: record.accumulatedCode,
    };
  } catch {
    return null;
  }
}

export function App() {
  const [session, setSession] = useState<ProjectSession | null>(() => loadSavedSession());
  const [step, setStep] = useState<Step>('PLAN');
  const [apiKey, setApiKey] = useState('');
  const [projectGoal, setProjectGoal] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>(() => session?.difficulty ?? 'Lv.2 중급');
  const [goal, setGoal] = useState(() =>
    session ? formatMilestoneGoal(session.milestones[session.currentStepIndex]) : '',
  );
  const [blueprint, setBlueprint] = useState('');
  const [structuredBlueprint, setStructuredBlueprint] = useState<StructuredBlueprint | null>(null);
  const [slotValues, setSlotValues] = useState<Record<string, string>>({});
  const [slotBlockMap, setSlotBlockMap] = useState<Record<string, string>>({});
  const [editorMode, setEditorMode] = useState<'interactive' | 'raw'>('interactive');
  const [userCode, setUserCode] = useState(() => session?.accumulatedCode ?? '');
  const [lastSubmittedCode, setLastSubmittedCode] = useState('');
  const [reviewResult, setReviewResult] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      if (session) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // localStorage 용량 초과 또는 비활성 환경 무시
    }
  }, [session]);

  const activeMilestone = session?.milestones[session.currentStepIndex];

  const resetBlueprintState = () => {
    setBlueprint('');
    setStructuredBlueprint(null);
    setSlotValues({});
    setSlotBlockMap({});
  };

  // 0단계: 프로젝트 마스터 플랜(마일스톤) 생성
  const handleCreatePlan = async () => {
    if (!apiKey.trim()) return alert('Gemini API 키를 입력해주세요.');
    if (!projectGoal.trim()) return alert('만들고 싶은 프로젝트 주제를 입력해주세요.');

    setLoading(true);
    try {
      const milestones = await fetchProjectPlan(projectGoal.trim(), difficulty, apiKey.trim());
      const nextSession: ProjectSession = {
        projectTitle: projectGoal.trim(),
        difficulty,
        milestones,
        currentStepIndex: 0,
        accumulatedCode: '',
      };
      setSession(nextSession);
      setGoal(formatMilestoneGoal(milestones[0]));
      setUserCode('');
      setLastSubmittedCode('');
      resetBlueprintState();
      setReviewResult('');
    } catch (error) {
      alert(error instanceof Error ? error.message : '프로젝트 로드맵 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMilestone = (index: number) => {
    if (!session) return;
    setSession({ ...session, currentStepIndex: index });
    setGoal(formatMilestoneGoal(session.milestones[index]));
  };

  const handleProceedToGoal = () => {
    if (!session) return;
    setGoal(formatMilestoneGoal(session.milestones[session.currentStepIndex]));
    setDifficulty(session.difficulty);
    setStep('GOAL');
  };

  // 1단계 -> 2단계 전환 (증분 설계도 생성)
  const handleGenerateBlueprint = async () => {
    if (!apiKey.trim()) return alert('Gemini API 키를 입력해주세요.');
    if (!goal.trim()) return alert('구현하고 싶은 기능을 입력해주세요.');

    setLoading(true);
    try {
      const accumulated = session?.accumulatedCode ?? '';
      const result = await fetchBlueprint(apiKey.trim(), goal, difficulty, accumulated);
      setBlueprint(result.rawText);
      setStructuredBlueprint(result.structured);
      setSlotValues({});
      setSlotBlockMap({});

      if (result.structured) {
        setEditorMode('interactive');
        setUserCode(assembleTemplateCode(result.structured.template, {}));
      } else {
        setEditorMode('raw');
        if (accumulated.trim()) {
          setUserCode(accumulated);
        } else if (!userCode.trim()) {
          const blueprintCode = extractCodeBlock(result.rawText);
          if (blueprintCode) {
            setUserCode(blueprintCode);
          }
        }
      }
      setStep('BUILD');
    } catch (error) {
      alert(error instanceof Error ? error.message : '설계도 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSlotChange = (
    nextValues: Record<string, string>,
    nextBlockMap: Record<string, string>,
  ) => {
    setSlotValues(nextValues);
    setSlotBlockMap(nextBlockMap);
    if (structuredBlueprint) {
      setUserCode(assembleTemplateCode(structuredBlueprint.template, nextValues));
    }
  };

  // 2단계 -> 3단계 전환 (코드 리뷰 및 사보타주 버그 출제)
  const handleSubmitCode = async () => {
    if (!apiKey.trim()) return alert('Gemini API 키를 입력해주세요.');
    if (!userCode.trim()) return alert('코드를 작성해주세요.');

    setLoading(true);
    try {
      const result = await fetchCodeReview(apiKey.trim(), goal, difficulty, userCode);
      setLastSubmittedCode(userCode);
      setReviewResult(result);
      setStep('REVIEW');
    } catch (error) {
      alert(error instanceof Error ? error.message : '코드 리뷰 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCodeInEditor = (code: string) => {
    setUserCode(code);
    setEditorMode('raw');
    setStep('BUILD');
  };

  // 3단계 완료 -> 누적 코드 저장 및 다음 마일스톤으로 전환
  const handleCompleteMilestone = () => {
    if (!session) {
      setStep('PLAN');
      return;
    }

    const verifiedCode = lastSubmittedCode || userCode;
    const updatedMilestones = session.milestones.map((item, idx) =>
      idx === session.currentStepIndex ? { ...item, completed: true } : item,
    );
    const nextIndex = Math.min(
      session.currentStepIndex + 1,
      Math.max(0, updatedMilestones.length - 1),
    );

    const updatedSession: ProjectSession = {
      ...session,
      difficulty,
      milestones: updatedMilestones,
      currentStepIndex: nextIndex,
      accumulatedCode: verifiedCode,
    };

    setSession(updatedSession);
    setUserCode(verifiedCode);
    setLastSubmittedCode('');
    resetBlueprintState();
    setReviewResult('');
    setGoal(formatMilestoneGoal(updatedMilestones[nextIndex]));
    setStep('PLAN');
  };

  const handleResetProject = () => {
    setSession(null);
    setProjectGoal('');
    setGoal('');
    resetBlueprintState();
    setUserCode('');
    setLastSubmittedCode('');
    setReviewResult('');
    setStep('PLAN');
  };

  return (
    <div className={step === 'BUILD' ? 'app-shell app-shell--wide' : 'app-shell'}>
      <Header step={step} />

      {step === 'PLAN' && (
        <PlanStep
          apiKey={apiKey}
          onApiKeyChange={setApiKey}
          projectGoal={projectGoal}
          onProjectGoalChange={setProjectGoal}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          session={session}
          loading={loading}
          onCreatePlan={handleCreatePlan}
          onSelectMilestone={handleSelectMilestone}
          onProceedToGoal={handleProceedToGoal}
          onResetProject={handleResetProject}
        />
      )}

      {step === 'GOAL' && (
        <GoalStep
          apiKey={apiKey}
          onApiKeyChange={setApiKey}
          goal={goal}
          onGoalChange={setGoal}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          milestoneTitle={activeMilestone?.title}
          hasAccumulatedCode={Boolean(session?.accumulatedCode.trim())}
          loading={loading}
          onBackToPlan={() => setStep('PLAN')}
          onGenerateBlueprint={handleGenerateBlueprint}
        />
      )}

      {step === 'BUILD' && (
        <BuildStep
          difficulty={difficulty}
          goal={goal}
          blueprint={blueprint}
          structuredBlueprint={structuredBlueprint}
          slotValues={slotValues}
          slotBlockMap={slotBlockMap}
          editorMode={editorMode}
          onEditorModeChange={setEditorMode}
          onSlotChange={handleSlotChange}
          userCode={userCode}
          onUserCodeChange={setUserCode}
          loading={loading}
          onBack={() => setStep('GOAL')}
          onSubmitCode={handleSubmitCode}
        />
      )}

      {step === 'REVIEW' && (
        <ReviewStep
          difficulty={difficulty}
          reviewResult={reviewResult}
          isLastMilestone={
            session ? session.currentStepIndex >= session.milestones.length - 1 : true
          }
          onBackToEditor={() => setStep('BUILD')}
          onOpenCodeInEditor={handleOpenCodeInEditor}
          onCompleteMilestone={handleCompleteMilestone}
        />
      )}
    </div>
  );
}

export default App;
