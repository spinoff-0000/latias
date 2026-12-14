import { useState } from 'react';

type Step = 'GOAL' | 'BUILD' | 'REVIEW';
type Difficulty = 'Lv.1 입문' | 'Lv.2 중급' | 'Lv.3 고급';

export function App() {
  const [step, setStep] = useState<Step>('GOAL');
  const [goal, setGoal] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Lv.2 중급');
  const [userCode, setUserCode] = useState('');

  // 1단계 -> 2단계 전환 (나중에 여기에 Gemini API 호출 연결)
  const handleGenerateBlueprint = () => {
    if (!goal.trim()) return alert('구현하고 싶은 기능을 입력해주세요.');
    setStep('BUILD');
  };

  // 2단계 -> 3단계 전환 (나중에 여기에 코드 리뷰 & 사보타주 API 연결)
  const handleSubmitCode = () => {
    if (!userCode.trim()) return alert('코드를 작성해주세요.');
    setStep('REVIEW');
  };

  // 처음으로 초기화
  const handleReset = () => {
    setGoal('');
    setUserCode('');
    setStep('GOAL');
  };

  return (
    <div style={{ maxWidth: '800px', margin: '40px auto', padding: '0 20px', fontFamily: 'sans-serif' }}>
      <header style={{ borderBottom: '1px solid #ddd', paddingBottom: '16px', marginBottom: '24px' }}>
        <h1 style={{ margin: 0 }}>Latias (라티아스)</h1>
        <p style={{ color: '#666', margin: '4px 0 0' }}>현재 훈련 단계: <strong>{step}</strong></p>
      </header>

      {/* STEP 1: 목표 설정 */}
      {step === 'GOAL' && (
        <section>
          <h2>1. 오늘 직접 구현할 기능은 무엇인가요?</h2>
          <div style={{ marginBottom: '12px' }}>
            <label>난이도 선택: </label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
              <option value="Lv.1 입문">Lv.1 입문 (빈칸 뚫기)</option>
              <option value="Lv.2 중급">Lv.2 중급 (주석 가이드)</option>
              <option value="Lv.3 고급">Lv.3 고급 (논리 명세서)</option>
            </select>
          </div>
          <textarea
            rows={4}
            style={{ width: '100%', padding: '10px', boxSizing: 'border-box' }}
            placeholder="예: 이메일 형식과 비밀번호 6자 이상을 검증하는 함수 만들기"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          />
          <button
            onClick={handleGenerateBlueprint}
            style={{ marginTop: '12px', padding: '10px 20px', cursor: 'pointer' }}
          >
            설계도 받기 (정답 코드 차단)
          </button>
        </section>
      )}

      {/* STEP 2: 설계도 확인 및 코드 직접 작성 */}
      {step === 'BUILD' && (
        <section>
          <h2>2. 설계도 확인 및 직접 구현 ({difficulty})</h2>
          <div style={{ background: '#f5f5f5', padding: '16px', borderRadius: '6px', marginBottom: '16px' }}>
            <strong>[미션 목표]</strong> {goal}
            <p style={{ margin: '8px 0 0', fontSize: '14px', color: '#333' }}>
              ※ 이곳에 AI가 생성한 {difficulty} 맞춤형 설계도(의사코드/주석)가 출력됩니다.
            </p>
          </div>
          <textarea
            rows={12}
            style={{ width: '100%', padding: '10px', fontFamily: 'monospace', boxSizing: 'border-box' }}
            placeholder="// 여기에 직접 코드를 작성하세요..."
            value={userCode}
            onChange={(e) => setUserCode(e.target.value)}
          />
          <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
            <button onClick={() => setStep('GOAL')} style={{ padding: '10px 16px' }}>이전으로</button>
            <button onClick={handleSubmitCode} style={{ padding: '10px 20px', cursor: 'pointer' }}>
              코드 제출 및 리뷰 받기
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: 코드 리뷰 및 의도적 버그 미션 */}
      {step === 'REVIEW' && (
        <section>
          <h2>3. 코드 리뷰 & 돌발 버그 미션</h2>
          <div style={{ background: '#eef6ff', padding: '16px', borderRadius: '6px', marginBottom: '16px' }}>
            <strong>[AI 사수의 코드 리뷰]</strong>
            <p style={{ margin: '8px 0 0' }}>제출하신 코드({userCode.length}자)에 대한 분석 및 사보타주 버그 문제가 여기에 표시됩니다.</p>
          </div>
          <button onClick={handleReset} style={{ padding: '10px 20px', cursor: 'pointer' }}>
            훈련 완료 (새 미션 시작)
          </button>
        </section>
      )}
    </div>
  );
}

export default App;