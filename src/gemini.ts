// src/gemini.ts
export type Difficulty = 'Lv.1 입문' | 'Lv.2 중급' | 'Lv.3 고급';

export async function fetchBlueprint(
    apiKey: string,
    goal: string,
    difficulty: Difficulty
): Promise<string> {
    const difficultyGuide: Record<Difficulty, string> = {
        'Lv.1 입문':
            '전체 코드 구조를 보여주되, 핵심 조건문이나 로직 2~3곳은 /* TODO: 설명 */ 형태로 빈칸을 뚫어서 제공하세요. 완성된 정답 코드는 절대 쓰지 마세요.',
        'Lv.2 중급':
            '실제 동작하는 코드는 한 줄도 작성하지 말고, 함수의 뼈대 안에 단계별 구현 순서와 핵심 힌트만 주석(// Step 1...)으로 작성해 주세요.',
        'Lv.3 고급':
            '코드를 전혀 제공하지 말고, 요구사항 명세(입력값, 출력값, 예외 처리)와 단계별 논리 흐름(의사코드)만 텍스트로 정리해 주세요.',
    };

    const systemPrompt = `당신은 코딩 훈련 서비스 'Latias'의 시니어 개발자 사수입니다.
인사말이나 잡담 없이 바로 설계도 본문만 간결하게 출력하세요.
절대 완성된 정답 코드를 제공하지 마세요.
난이도 지침(${difficulty}): ${difficultyGuide[difficulty]}`;

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [
                    {
                        parts: [
                            {
                                text: `${systemPrompt}\n\n[사용자 구현 목표]: ${goal}`,
                            },
                        ],
                    },
                ],
                generationConfig: {
                    maxOutputTokens: 8192,
                },
            }),
        }
    );

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `API 호출 실패 (${response.status})`);
    }

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '설계도를 생성하지 못했습니다.';
}

export async function fetchCodeReview(
    apiKey: string,
    goal: string,
    difficulty: Difficulty,
    userCode: string
): Promise<string> {
    const systemPrompt = `당신은 코딩 훈련 서비스 'Latias'의 까다로운 시니어 개발자 사수입니다.
인사말이나 잡담 없이 아래 두 가지 섹션만 간결하고 명확하게 출력하세요.

[1. 실무 코드 리뷰]
- 사용자가 작성한 코드가 목표를 달성했는지 평가하고, 놓친 엣지 케이스(예외 처리)나 개선할 점을 2~3줄로 날카롭게 지적하세요.

[2. 돌발 버그 미션 (Sabotage)]
- 방금 사용자가 작성한 코드를 기반으로, 치명적인 논리 버그나 오타 1개를 몰래 심어 변형한 코드 블록을 제시하세요.
- 단, 어디를 고장 냈는지 정답은 절대 알려주지 말고 "이 코드에 버그 1개를 심었습니다. 어떤 상황에서 오작동하는지 찾아 수정해 보세요."라고만 출제하세요.`;

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [
                    {
                        parts: [
                            {
                                text: `${systemPrompt}\n\n[구현 목표]: ${goal}\n[난이도]: ${difficulty}\n[사용자 제출 코드]:\n${userCode}`,
                            },
                        ],
                    },
                ],
                generationConfig: {
                    maxOutputTokens: 8192,
                },
            }),
        }
    );

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `API 호출 실패 (${response.status})`);
    }

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '코드 리뷰를 생성하지 못했습니다.';
}