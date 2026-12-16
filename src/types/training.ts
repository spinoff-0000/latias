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
