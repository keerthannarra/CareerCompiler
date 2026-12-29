import React from 'react';

const steps = [
  { number: '01', label: 'Upload resume', href: '/' },
  { number: '02', label: 'Add job', href: null },
  { number: '03', label: 'Optimize', href: null },
  { number: '04', label: 'Review & export', href: null },
];

export function WorkflowNav({ activeStep }: { activeStep: number }) {
  return (
    <ol className="workflow-nav" aria-label="Resume optimization progress">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const state = stepNumber < activeStep ? 'complete' : stepNumber === activeStep ? 'active' : 'pending';
        const content = (
          <>
            <span className="workflow-number">{step.number}</span>
            <span>{step.label}</span>
          </>
        );

        return (
          <li key={step.number} className={`workflow-step ${state}`}>
            {step.href && stepNumber === activeStep ? <span>{content}</span> : step.href ? <a href={step.href}>{content}</a> : <span>{content}</span>}
          </li>
        );
      })}
    </ol>
  );
}
