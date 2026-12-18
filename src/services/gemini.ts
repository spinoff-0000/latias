import type { Difficulty, Milestone } from '../types/training';

export type { Difficulty };

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

interface RawMilestoneItem {
  id?: unknown;
  title?: unknown;
  description?: unknown;
}

function normalizeMilestones(raw: unknown): Milestone[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('마일스톤 목록을 올바르게 파싱하지 못했습니다.');
  }

  return raw.slice(0, 4).map((item, idx) => {
    const record = (typeof item === 'object' && item !== null ? item : {}) as RawMilestoneItem;
    const title =
      typeof record.title === 'string' && record.title.trim()
        ? record.title.trim()
        : `${idx + 1}단계 마일스톤`;
    const description =
      typeof record.description === 'string' && record.description.trim()
        ? record.description.trim()
        : '요구사항에 맞게 기능을 구현하세요.';

    return {
      id: typeof record.id === 'number' ? record.id : idx + 1,
      title,
      description,
      completed: false,
    };
  });
}

function extractJsonArray(text: string): unknown {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('AI 응답에서 유효한 JSON 마일스톤 배열을 찾지 못했습니다.');
  }
}

export async function fetchProjectPlan(
  projectGoal: string,
  difficulty: Difficulty,
  apiKey: string,
): Promise<Milestone[]> {
  const systemPrompt = `당신은 코딩 훈련 서비스 'Latias'의 시니어 아키텍트입니다.
사용자가 '${projectGoal}' 프로젝트를 단일 HTML/CSS/JS 파일(하나의 완결된 코드)로 점진적으로 완성할 수 있도록, 순차적으로 살을 붙여나가는 3~4단계 마일스톤을 JSON 배열로 반환하세요.
난이도(${difficulty})를 고려해 단계별 범위를 적절히 나누세요.
반드시 아래 스키마의 JSON 배열만 출력하세요:
[
  { "id": 1, "title": "1단계: ...", "description": "구체적인 구현 요구사항" }
]`;

  const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: `${systemPrompt}\n\n[프로젝트 목표]: ${projectGoal}` }],
        },
      ],
      generationConfig: {
        maxOutputTokens: 4096,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              id: { type: 'INTEGER' },
              title: { type: 'STRING' },
              description: { type: 'STRING' },
            },
            required: ['id', 'title', 'description'],
          },
        },
      },
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `API 호출 실패 (${response.status})`);
  }

  const data = await response.json();
  const text: string = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!text.trim()) {
    throw new Error('프로젝트 로드맵을 생성하지 못했습니다.');
  }

  return normalizeMilestones(extractJsonArray(text));
}

export async function fetchBlueprint(
  apiKey: string,
  goal: string,
  difficulty: Difficulty,
  accumulatedCode = '',
): Promise<string> {
  const difficultyGuide: Record<Difficulty, string> = {
    'Lv.1 입문':
      '파슨스 문제(Parsons Problem - 코드 조각 조립) 형식으로 출제하세요. 필요한 정답 코드 조각(HTML 태그, CSS 속성, JS 구문 등)을 코드 블록 최상단 주석([코드 조각 은행 - 아래 조각들을 올바른 위치에 배치하세요])에 번호를 매겨 순서를 무작위로 섞어 전부 제시하고, 본문 코드에는 조각이 들어갈 위치만 /* 조각 배치 */ 또는 <!-- 여기에 ... 조각 배치 --> 주석으로 표시하세요. 완성된 정답 본문을 그대로 조립해 주지 마세요.',
    'Lv.2 중급':
      '클로즈 테스트(Cloze Test - 핵심 빈칸 채우기) 형식으로 출제하세요. 전체 뼈대와 보조 코드는 모두 완성된 상태로 제공하되, 핵심 메서드명·CSS 속성값·HTML 속성·조건식 등 핵심 키워드 부분만 `/* ___ */` 또는 `___` 형태의 빈칸으로 뚫어 놓으세요.',
    'Lv.3 고급':
      '명세 기반 구현(Spec-driven) 형식으로 출제하세요. 정답 코드나 코드 조각을 전혀 제공하지 말고, 구현해야 할 기능의 동작 원리·입출력·예외 처리 조건만 주석/텍스트 명세로 제시해 사용자가 스스로 구조를 설계하고 작성하게 하세요.',
  };

  const hasAccumulated = accumulatedCode.trim().length > 0;
  const contextSection = hasAccumulated
    ? `\n\n[이전 단계까지 완성된 누적 코드]:\n\`\`\`html\n${accumulatedCode}\n\`\`\`\n\n주의: 위 기존 코드를 전체 재출력하지 마세요. 기존 코드를 망가뜨리지 않으면서 이번 마일스톤 기능을 추가하기 위해 어느 위치(태그/함수)에 무엇을 수정·추가해야 하는지 증분(Incremental) 설계도만 작성하세요.`
    : '';

  const systemPrompt = `당신은 코딩 훈련 서비스 'Latias'의 시니어 개발자 사수입니다.
인사말이나 잡담 없이 바로 설계도 본문만 간결하게 출력하세요.
절대 완성된 정답 코드를 제공하지 마세요.
난이도 지침(${difficulty}): ${difficultyGuide[difficulty]}`;

  const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `${systemPrompt}\n\n[이번 마일스톤 구현 목표]: ${goal}${contextSection}`,
            },
          ],
        },
      ],
      generationConfig: {
        maxOutputTokens: 8192,
      },
    }),
  });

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
  userCode: string,
): Promise<string> {
  const systemPrompt = `당신은 코딩 훈련 서비스 'Latias'의 까다로운 시니어 개발자 사수입니다.
인사말이나 잡담 없이 아래 두 가지 섹션만 간결하고 명확하게 출력하세요.

[1. 실무 코드 리뷰]
- 사용자가 작성한 코드가 목표를 달성했는지 평가하고, 놓친 엣지 케이스(예외 처리)나 개선할 점을 2~3줄로 날카롭게 지적하세요.

[2. 돌발 버그 미션 (Sabotage)]
- 방금 사용자가 작성한 코드를 기반으로, 치명적인 논리 버그나 오타 1개를 몰래 심어 변형한 코드 블록을 제시하세요.
- 단, 어디를 고장 냈는지 정답은 절대 알려주지 말고 "이 코드에 버그 1개를 심었습니다. 어떤 상황에서 오작동하는지 찾아 수정해 보세요."라고만 출제하세요.`;

  const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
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
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `API 호출 실패 (${response.status})`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '코드 리뷰를 생성하지 못했습니다.';
}
