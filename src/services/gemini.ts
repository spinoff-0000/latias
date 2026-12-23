import type {
  BlueprintMode,
  BlueprintResult,
  BlueprintSlot,
  CodeBlockItem,
  Difficulty,
  Milestone,
  StructuredBlueprint,
} from '../types/training';

export type { Difficulty };

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

interface RawMilestoneItem {
  id?: unknown;
  title?: unknown;
  description?: unknown;
}

interface RawStructuredBlueprint {
  summary?: unknown;
  template?: unknown;
  slots?: unknown;
  blocks?: unknown;
}

interface RawSlotItem {
  id?: unknown;
  hint?: unknown;
}

interface RawBlockItem {
  id?: unknown;
  code?: unknown;
}

export function assembleTemplateCode(
  template: string,
  slotValues: Record<string, string>,
): string {
  return template.replace(/\{\{([a-zA-Z0-9_-]+)\}\}/g, (_, id: string) => slotValues[id] ?? '');
}

function shuffleOnce<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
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

function extractJsonObject(text: string): unknown {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('유효한 JSON 객체를 찾지 못했습니다.');
  }
}

function extractTemplateSlotIds(template: string): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  const regex = /\{\{([a-zA-Z0-9_-]+)\}\}/g;

  for (const match of template.matchAll(regex)) {
    const id = match[1];
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
}

function normalizeStructuredBlueprint(
  raw: unknown,
  expectedMode: BlueprintMode,
): StructuredBlueprint | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as RawStructuredBlueprint;

  if (typeof record.template !== 'string' || !record.template.trim()) {
    return null;
  }

  const template = record.template;
  const templateSlotIds = extractTemplateSlotIds(template);
  if (templateSlotIds.length === 0) {
    return null;
  }

  const rawHintMap = new Map<string, string>();
  if (Array.isArray(record.slots)) {
    for (const entry of record.slots) {
      if (typeof entry !== 'object' || entry === null) continue;
      const slot = entry as RawSlotItem;
      if (typeof slot.id === 'string' && slot.id.trim()) {
        const hint =
          typeof slot.hint === 'string' && slot.hint.trim()
            ? slot.hint.trim()
            : '알맞은 코드를 채우세요';
        rawHintMap.set(slot.id.trim(), hint);
      }
    }
  }

  const slots: BlueprintSlot[] = templateSlotIds.map((id, idx) => ({
    id,
    hint: rawHintMap.get(id) ?? `빈칸 ${idx + 1}`,
  }));

  let blocks: CodeBlockItem[] = [];
  if (expectedMode === 'parsons') {
    if (!Array.isArray(record.blocks)) return null;
    const validBlocks: CodeBlockItem[] = [];
    record.blocks.forEach((entry, idx) => {
      if (typeof entry !== 'object' || entry === null) return;
      const block = entry as RawBlockItem;
      if (typeof block.code === 'string' && block.code.trim()) {
        const id =
          typeof block.id === 'string' && block.id.trim() ? block.id.trim() : `block_${idx + 1}`;
        validBlocks.push({ id, code: block.code });
      }
    });

    if (validBlocks.length === 0) return null;
    // 데이터 수신 직후 딱 1회만 셔플해 클릭 리렌더링 시 순서가 바뀌지 않도록 고정
    blocks = shuffleOnce(validBlocks);
  }

  const summary =
    typeof record.summary === 'string' && record.summary.trim()
      ? record.summary.trim()
      : '설계도 빈칸을 채워 기능을 완성하세요.';

  return {
    mode: expectedMode,
    summary,
    template,
    slots,
    blocks,
  };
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
): Promise<BlueprintResult> {
  const hasAccumulated = accumulatedCode.trim().length > 0;

  // Lv.3 고급: 코드 없이 동작 원리·입출력 명세만 텍스트로 제공
  if (difficulty === 'Lv.3 고급') {
    const contextSection = hasAccumulated
      ? `\n\n[이전 단계까지 완성된 누적 코드]:\n\`\`\`html\n${accumulatedCode}\n\`\`\`\n\n주의: 위 기존 코드를 전체 재출력하지 마세요. 기존 코드를 망가뜨리지 않으면서 이번 마일스톤 기능을 추가하기 위해 어느 위치(태그/함수)에 무엇을 수정·추가해야 하는지 증분(Incremental) 명세만 작성하세요.`
      : '';

    const systemPrompt = `당신은 코딩 훈련 서비스 'Latias'의 시니어 개발자 사수입니다.
인사말이나 잡담 없이 바로 설계도 본문만 간결하게 출력하세요.
절대 완성된 정답 코드를 제공하지 마세요.
난이도 지침(Lv.3 고급): 명세 기반 구현(Spec-driven) 형식으로 출제하세요. 정답 코드나 코드 조각을 전혀 제공하지 말고, 구현해야 할 기능의 동작 원리·입출력·예외 처리 조건만 주석/텍스트 명세로 제시해 사용자가 스스로 구조를 설계하고 작성하게 하세요.`;

    const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: `${systemPrompt}\n\n[이번 마일스톤 구현 목표]: ${goal}${contextSection}` }],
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
    const rawText: string =
      data.candidates?.[0]?.content?.parts?.[0]?.text || '설계도를 생성하지 못했습니다.';
    return { rawText, structured: null };
  }

  const expectedMode: BlueprintMode = difficulty === 'Lv.1 입문' ? 'parsons' : 'cloze';
  const incrementalRule = hasAccumulated
    ? `\n\n[이전 단계까지 완성된 누적 코드]:\n${accumulatedCode}\n\n증분 규칙: 위 기존 코드를 망가뜨리지 않고 그대로 유지한 상태에서, 이번 마일스톤에 필요한 새 HTML/CSS/JS 영역만 추가하고 그 핵심 위치에 {{slot_n}} 플레이스홀더를 배치한 전체 단일 template을 반환하세요.`
    : '';

  const modePrompt =
    expectedMode === 'parsons'
      ? `출제 방식 (Lv.1 입문 - 코드 블록 조립 / Parsons Problem):
- template: 단일 HTML/CSS/JS 파일 문자열을 작성하되, 핵심 HTML 태그·CSS 속성·JS 구문 4~8곳을 {{slot_1}}, {{slot_2}} ... 플레이스홀더로 비워 두세요.
- template 안에 정답 번호("1번 조각" 등), 주석 은행, 완성된 정답 구문을 넣지 마세요.
- slots: template에 등장한 각 slot id에 대해 정답 코드를 직접 노출하지 않는 짧은 역할 힌트(예: "할 일 입력창 태그")를 작성하세요.
- blocks: 빈칸에 들어갈 실제 코드 조각들을 id("block_1", "block_2" ...)와 code로 제공하세요. (조각 개수와 슬롯 개수가 일치하도록 구성)`
      : `출제 방식 (Lv.2 중급 - 핵심 빈칸 채우기 / Cloze Test):
- template: 전체 뼈대와 보조 코드는 모두 완성된 단일 HTML/CSS/JS 파일 문자열로 작성하되, 핵심 메서드명·CSS 속성값·HTML 속성·조건식 4~8곳만 {{slot_1}}, {{slot_2}} ... 플레이스홀더로 비워 두세요.
- slots: template에 등장한 각 slot id에 대해 정답 키워드를 직접 노출하지 않는 짧은 문맥 힌트(예: "flex 방향 또는 배치 속성값", "입력값 공백 제거 메서드")를 작성하세요.
- blocks: 빈 배열 []로 반환하세요.`;

  const systemPrompt = `당신은 코딩 훈련 서비스 'Latias'의 시니어 개발자 사수입니다.
반드시 지정된 JSON 스키마로만 응답하세요. 인사말이나 마크다운 설명을 JSON 밖에 쓰지 마세요.
절대 template의 빈칸 자리에 정답 코드를 채워 넣지 마세요.
${modePrompt}`;

  const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `${systemPrompt}\n\n[이번 마일스톤 구현 목표]: ${goal}${incrementalRule}`,
            },
          ],
        },
      ],
      generationConfig: {
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            summary: { type: 'STRING' },
            template: { type: 'STRING' },
            slots: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  id: { type: 'STRING' },
                  hint: { type: 'STRING' },
                },
                required: ['id', 'hint'],
              },
            },
            blocks: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  id: { type: 'STRING' },
                  code: { type: 'STRING' },
                },
                required: ['id', 'code'],
              },
            },
          },
          required: ['summary', 'template', 'slots', 'blocks'],
        },
      },
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `API 호출 실패 (${response.status})`);
  }

  const data = await response.json();
  const rawText: string =
    data.candidates?.[0]?.content?.parts?.[0]?.text || '설계도를 생성하지 못했습니다.';

  try {
    const parsed = extractJsonObject(rawText);
    const structured = normalizeStructuredBlueprint(parsed, expectedMode);
    if (structured) {
      return {
        rawText: structured.summary || rawText,
        structured,
      };
    }
  } catch {
    // JSON 파싱 또는 슬롯 검증 실패 시 기존 자유 에디터(Fallback)로 안전 전환
  }

  return { rawText, structured: null };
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
