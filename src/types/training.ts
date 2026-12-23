export type Difficulty = 'Lv.1 입문' | 'Lv.2 중급' | 'Lv.3 고급';

export type Step = 'PLAN' | 'GOAL' | 'BUILD' | 'REVIEW';

export interface Milestone {
  id: number;
  title: string;
  description: string;
  completed: boolean;
}

export interface ProjectSession {
  projectTitle: string;
  difficulty: Difficulty;
  milestones: Milestone[];
  currentStepIndex: number;
  accumulatedCode: string;
}

export type BlueprintMode = 'parsons' | 'cloze';

export interface BlueprintSlot {
  id: string;
  hint: string;
}

export interface CodeBlockItem {
  id: string;
  code: string;
}

export interface StructuredBlueprint {
  mode: BlueprintMode;
  summary: string;
  template: string;
  slots: BlueprintSlot[];
  blocks: CodeBlockItem[];
}

export interface BlueprintResult {
  rawText: string;
  structured: StructuredBlueprint | null;
}
