import { useState } from 'react';
import { fetchBlueprint, fetchCodeReview, type Difficulty } from './gemini';

type Step = 'GOAL' | 'BUILD' | 'REVIEW';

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

  return (
    <div style={{ maxWidth: '800px', margin: '40px auto', padding: '0 20px', fontFamily: 'sans-serif', textAlign: 'left' }}>
      <header style={{ borderBottom: '1px solid #444', paddingBottom: '16px', marginBottom: '24px' }}>
        <h1 style={{ margin: 0 }}>Latias (라티아스)</h1>
        <p style={{ color: '#aaa', margin: '4px 0 0' }}>현재 훈련 단계: <strong>{step}</strong></p>
      </header>

      {/* STEP 1: 목표 설정 */}
      {step === 'GOAL' && (
        <section>
          <div style={{ marginBottom: '16px', padding: '12px', background: '#222', borderRadius: '6px' }}>
            <label style={{ display: 'block', fontSize: '14px', marginBottom: '6px', fontWeight: 'bold' }}>
              Gemini API Key (브라우저 메모리에만 임시 유지됨)
            </label>
            <input
              type="password"
              style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
              placeholder="무료 API 키 입력"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </div>

          <h2>1. 오늘 직접 구현할 기능은 무엇인가요?</h2>
          <div style={{ marginBottom: '12px' }}>
            <label>난이도 선택: </label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} style={{ padding: '4px 8px' }}>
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
            disabled={loading}
            style={{ marginTop: '12px', padding: '10px 20px', cursor: loading ? 'wait' : 'pointer' }}
          >
            {loading ? '설계도 생성 중...' : '설계도 받기 (정답 코드 차단)'}
          </button>
        </section>
      )}

      {/* STEP 2: 설계도 확인 및 코드 직접 작성 */}
      {step === 'BUILD' && (
        <section>
          <h2>2. 설계도 확인 및 직접 구현 ({difficulty})</h2>
          <div style={{ background: '#f5f5f5', color: '#111', padding: '16px', borderRadius: '6px', marginBottom: '16px' }}>
            <strong>[미션 목표]</strong> {goal}
            <pre style={{ whiteSpace: 'pre-wrap', marginTop: '12px', fontSize: '14px', lineHeight: '1.6', fontFamily: 'monospace' }}>
              {blueprint}
            </pre>
          </div>
          <textarea
            rows={12}
            style={{ width: '100%', padding: '10px', fontFamily: 'monospace', boxSizing: 'border-box' }}
            placeholder="// 여기에 직접 코드를 작성하세요..."
            value={userCode}
            onChange={(e) => setUserCode(e.target.value)}
          />
          <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
            <button onClick={() => setStep('GOAL')} disabled={loading} style={{ padding: '10px 16px' }}>
              이전으로
            </button>
            <button
              onClick={handleSubmitCode}
              disabled={loading}
              style={{ padding: '10px 20px', cursor: loading ? 'wait' : 'pointer' }}
            >
              {loading ? '코드 분석 및 버그 생성 중...' : '코드 제출 및 리뷰 받기'}
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: 코드 리뷰 및 의도적 버그 미션 */}
      {step === 'REVIEW' && (
        <section>
          <h2>3. 코드 리뷰 & 돌발 버그 미션</h2>
          <div style={{ background: '#eef6ff', color: '#111', padding: '16px', borderRadius: '6px', marginBottom: '16px' }}>
            <pre style={{ whiteSpace: 'pre-wrap', margin: 0, fontSize: '14px', lineHeight: '1.6', fontFamily: 'sans-serif' }}>
              {reviewResult}
            </pre>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => setStep('BUILD')} style={{ padding: '10px 16px', cursor: 'pointer' }}>
              버그 수정하러 에디터로 돌아가기
            </button>
            <button onClick={handleReset} style={{ padding: '10px 20px', cursor: 'pointer' }}>
              훈련 완료 (새 미션 시작)
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export default App;