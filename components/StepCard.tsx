'use client';

import { useId } from 'react';
import { DOCUMENTS } from '@/lib/copy';
import type { CountryCode, ScenarioStep } from '@/lib/types';
import { CountryTwistBadge } from './CountryTwistBadge';
import { CheckIcon } from './Icons';
import { RoleHandoff, roleTone } from './RoleHandoff';
import { RiskCallout } from './RiskCallout';

interface StepCardProps {
  step: ScenarioStep;
  totalSteps: number;
  countryCode: CountryCode;
}

export function StepCard({ step, totalSteps, countryCode }: StepCardProps) {
  const generatedId = useId();
  const titleId = `step-title-${generatedId.replace(/:/g, '')}`;

  return (
    <article className="step-card" aria-labelledby={titleId}>
      <header className="step-card__header">
        <div className="step-card__pills">
          <span className="step-pill step-pill--navy">
            Step {step.order} of {totalSteps}
          </span>
          {step.milestone ? <span className="step-pill step-pill--teal">Milestone</span> : null}
          {step.isCountryTwist ? <span className="step-pill step-pill--amber">Country twist</span> : null}
        </div>
        <h3 id={titleId} className="step-card__title">
          {step.title}
        </h3>
        <p className="micro-label step-card__lead-label">Plain-English explanation</p>
        <p className="step-card__lead">{step.plainEnglish}</p>
      </header>

      <div className="step-card__grid">
        <section className="step-block">
          <h4 className="step-block__title">Why it matters</h4>
          <p className="step-block__text">{step.whyItMatters}</p>
        </section>

        <section className="step-block">
          <h4 className="step-block__title">Who acts at this step</h4>
          <ul className="role-list" aria-label="Roles acting at this step">
            {step.whoActs.map((role) => (
              <li key={role} className="role-chip" data-tone={roleTone(role)}>
                {role}
              </li>
            ))}
          </ul>
        </section>

        <section className="step-block step-block--gv">
          <h4 className="step-block__title">GlobalVertical action</h4>
          <p className="step-block__text">{step.gvAction}</p>
        </section>

        <section className="step-block step-block--buyer">
          <h4 className="step-block__title">Customer action</h4>
          <p className="step-block__text">{step.customerAction}</p>
        </section>

        <section className="step-block step-block--wide">
          <h4 className="step-block__title">Documents at this step</h4>
          <ul className="doc-pill-list" aria-label="Documents for this step">
            {step.documents.map((documentId) => (
              <li key={documentId} className="doc-pill">
                <CheckIcon size={14} aria-hidden="true" />
                <span>{DOCUMENTS[documentId].name}</span>
              </li>
            ))}
          </ul>
        </section>

        <RiskCallout risk={step.riskIfMissed} className="step-block--wide" />

        <CountryTwistBadge step={step} countryCode={countryCode} className="step-block--wide" />

        <RoleHandoff handoff={step.roleHandoff} className="step-block--wide" />
      </div>
    </article>
  );
}
