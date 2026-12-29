'use client';

import React from 'react';

export type AtsEvaluation = {
  id: string;
  scores: {
    overall: { score: number; label: string; formula: string };
    parsing_compatibility: { score: number; confidence: number; breakdown: Record<string, boolean> };
    job_match: { score: number; confidence: number; keyword_overlap: number; matched_count: number; missing_count: number };
    grounding: { score: number; grounded_claims: number; total_claims: number };
  };
  keywords: { matched: string[]; missing: string[] };
  issues: Array<{ id: string; type: string; severity: string; description: string; recommendation: string }>;
  recommendations: string[];
  disclaimer?: string;
};

interface AtsScorecardProps {
  evaluation: AtsEvaluation;
  onRefresh?: () => void;
}

export function AtsScorecard({ evaluation }: AtsScorecardProps) {
  const { scores, keywords, issues, recommendations } = evaluation;
  const overall = scores.overall.score;

  return (
    <section className="ats-review" aria-labelledby="ats-review-title">
      <header className="ats-review-header">
        <div>
          <span className="section-kicker">Resume analysis</span>
          <h2 id="ats-review-title">How your resume matches the role</h2>
          <p>These insights help you understand the strongest alignment and the gaps worth addressing.</p>
        </div>
        <div className="ats-overall" aria-label={`Overall match ${overall} out of 100`}>
          <strong>{overall}</strong>
          <span>/100</span>
          <small>{scores.overall.label}</small>
        </div>
      </header>

      <div className="ats-metrics">
        <div>
          <span>ATS structure</span>
          <strong>{scores.parsing_compatibility.score}%</strong>
          <small>Readability and document structure</small>
        </div>
        <div>
          <span>Job alignment</span>
          <strong>{scores.job_match.score}%</strong>
          <small>{keywords.matched.length} of {keywords.matched.length + keywords.missing.length} keywords matched</small>
        </div>
        <div>
          <span>Evidence grounding</span>
          <strong>{scores.grounding.score}%</strong>
          <small>Claims verified against your master resume</small>
        </div>
      </div>

      <div className="ats-keywords">
        <div>
          <div className="ats-section-heading">
            <h3>Matched skills</h3>
            <span>{keywords.matched.length}</span>
          </div>
          <div className="keyword-list">
            {keywords.matched.length ? keywords.matched.map((keyword) => (
              <span className="keyword matched" key={keyword}>{keyword}</span>
            )) : <p>No explicit keyword matches were found.</p>}
          </div>
        </div>

        {keywords.missing.length > 0 && (
          <div>
            <div className="ats-section-heading">
              <h3>Missing skills</h3>
              <span>{keywords.missing.length}</span>
            </div>
            <div className="keyword-list">
              {keywords.missing.map((keyword) => (
                <span className="keyword missing" key={keyword}>{keyword}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {issues.length > 0 && (
        <div className="ats-issues">
          <h3>Items to review</h3>
          <ul>
            {issues.map((issue) => (
              <li key={issue.id}>
                <strong>{issue.description}</strong>
                <span>{issue.recommendation}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="ats-recommendations">
          <h3>Recommended next actions</h3>
          <ol>
            {recommendations.map((recommendation) => <li key={recommendation}>{recommendation}</li>)}
          </ol>
        </div>
      )}

      {evaluation.disclaimer && <p className="ats-disclaimer">{evaluation.disclaimer}</p>}
    </section>
  );
}
