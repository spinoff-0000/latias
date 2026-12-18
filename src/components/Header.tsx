import { Fragment } from 'react';
import type { Step } from '../types/training';

const STEPS: { id: Step; label: string }[] = [
  { id: 'PLAN', label: '0. PLAN' },
  { id: 'GOAL', label: '1. GOAL' },
  { id: 'BUILD', label: '2. BUILD' },
  { id: 'REVIEW', label: '3. REVIEW' },
];

interface HeaderProps {
  step: Step;
}

export function Header({ step }: HeaderProps) {
  const currentStepIndex = STEPS.findIndex((item) => item.id === step);

  return (
    <header className="app-header">
      <div className="brand">
        <h1 className="brand-title">Latias (라티아스)</h1>
        <p className="brand-subtitle">능동형 코딩 훈련 워크벤치</p>
      </div>

      <nav className="stepper" aria-label="훈련 단계">
        {STEPS.map((item, idx) => {
          const isActive = item.id === step;
          const isDone = idx < currentStepIndex;
          const pillClass = isActive
            ? 'step-pill step-pill--active'
            : isDone
              ? 'step-pill step-pill--done'
              : 'step-pill';

          return (
            <Fragment key={item.id}>
              {idx > 0 && <span className="step-divider">/</span>}
              <span className={pillClass}>{item.label}</span>
            </Fragment>
          );
        })}
      </nav>
    </header>
  );
}
