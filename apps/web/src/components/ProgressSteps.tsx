import React from 'react';

export type StepStatus = 'pending' | 'running' | 'complete' | 'failed';

interface Step {
  id: string;
  label: string;
  status: StepStatus;
  description?: string;
}

interface ProgressStepsProps {
  steps: Step[];
}

export const ProgressSteps: React.FC<ProgressStepsProps> = ({ steps }) => {
  return (
    <ol className="progress-list" aria-label="Optimization stages">
      {steps.map((step) => (
        <li key={step.id} className={`progress-step ${step.status}`}>
          <span className="progress-indicator" aria-hidden="true">
            {step.status === 'complete' ? '✓' : step.status === 'failed' ? '!' : ''}
          </span>
          <div>
            <div className="progress-label">{step.label}</div>
            {step.description && <div className="progress-description">{step.description}</div>}
          </div>
          <span className="progress-status">
            {step.status === 'running' ? 'In progress' : step.status === 'complete' ? 'Complete' : step.status === 'failed' ? 'Stopped' : 'Waiting'}
          </span>
        </li>
      ))}
    </ol>
  );
};
