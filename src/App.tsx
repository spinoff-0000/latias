import { useState } from 'react';
import { BuildStep } from './components/BuildStep';
import { extractCodeBlock } from './components/FormattedContent';
import { GoalStep } from './components/GoalStep';
import { Header, type Step } from './components/Header';
import { ReviewStep } from './components/ReviewStep';
import { fetchBlueprint, fetchCodeReview, type Difficulty } from './gemini';
import './App.css';

export function App() {
  const [step, setStep] = useState<Step>('GOAL');
  const [apiKey, setApiKey] = useState('');
  const [goal, setGoal] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Lv.2 중급');
  const [blueprint, setBlueprint] = useState('');
  const [userCode, setUserCode] = useState('');
  const [reviewResult, setReviewResult] = useState('');
  const [loading, setLoading] = useState(false);

  // 1단계 -> 2단계 전환 (설계도 생성)
  const handleGenerateBlueprint = async () => {
    if (!apiKey.trim()) return alert('Gemini API 키를 입력해주세요.');
    if (!goal.trim()) return alert('구현하고 싶은 기능을 입력해주세요.');

    setLoading(true);
    try {
      const result = await fetchBlueprint(apiKey.trim(), goal, difficulty);
      setBlueprint(result);
      const blueprintCode = extractCodeBlock(result);
      if (blueprintCode && !userCode.trim()) {
        setUserCode(blueprintCode);
      }
      setStep('BUILD');
    } catch (error) {
      alert(error instanceof Error ? error.message : '설계도 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 2단계 -> 3단계 전환 (코드 리뷰 및 사보타주 버그 출제)
  const handleSubmitCode = async () => {
    if (!userCode.trim()) return alert('코드를 작성해주세요.');

    setLoading(true);
    try {
      const result = await fetchCodeReview(apiKey.trim(), goal, difficulty, userCode);
      setReviewResult(result);
      setStep('REVIEW');
    } catch (error) {
      alert(error instanceof Error ? error.message : '코드 리뷰 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setGoal('');
    setBlueprint('');
    setUserCode('');
    setReviewResult('');
    setStep('GOAL');
  };

  const handleOpenCodeInEditor = (code: string) => {
    setUserCode(code);
    setStep('BUILD');
  };

  return (
    <div className="app-shell">
      <Header step={step} />

      {step === 'GOAL' && (
        <GoalStep
          apiKey={apiKey}
          onApiKeyChange={setApiKey}
          goal={goal}
          onGoalChange={setGoal}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          loading={loading}
          onGenerateBlueprint={handleGenerateBlueprint}
        />
      )}

      {step === 'BUILD' && (
        <BuildStep
          difficulty={difficulty}
          goal={goal}
          blueprint={blueprint}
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
          onBackToEditor={() => setStep('BUILD')}
          onOpenCodeInEditor={handleOpenCodeInEditor}
          onReset={handleReset}
        />
      )}
    </div>
  );
}

export default App;
