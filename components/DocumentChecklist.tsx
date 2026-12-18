'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CHECKLIST_COPY,
  DOCUMENT_ORDER,
  DOCUMENTS,
  getDocumentGuidance,
  selectionSummary
} from '@/lib/copy';
import { saveStoredProgress, useScenarioStore } from '@/lib/store';
import { useScenarioView } from '@/lib/useScenarioView';
import type { DocumentId } from '@/lib/types';
import { CheckIcon, DownloadIcon, PrintIcon, ReplayIcon, SaveIcon } from './Icons';

interface LaneDocument {
  id: DocumentId;
  key: string;
  checked: boolean;
  owner: string;
  note: string;
}

function buildChecklistText(
  scenarioTitle: string,
  lane: string,
  documents: LaneDocument[],
  twistNotes: Array<{ title: string; note: string }>
): string {
  const checkedCount = documents.filter((document) => document.checked).length;
  const lines: string[] = [
    CHECKLIST_COPY.downloadTitle,
    '='.repeat(CHECKLIST_COPY.downloadTitle.length),
    `Lane: ${scenarioTitle}`,
    `Selection: ${lane}`,
    `Generated: ${new Date().toISOString()}`,
    `Progress: ${checkedCount} of ${documents.length} documents ready`,
    '',
    CHECKLIST_COPY.checklistHeading,
    ''
  ];

  documents.forEach((document) => {
    const master = DOCUMENTS[document.id];
    lines.push(`${document.checked ? '[x]' : '[ ]'} ${master.name}`);
    lines.push(`    Owner: ${document.owner}`);
    lines.push(`    What it is: ${master.description}`);
    lines.push(`    Lane note: ${document.note}`);
    lines.push('');
  });

  if (twistNotes.length > 0) {
    lines.push('Country-specific checkpoints');
    twistNotes.forEach((note) => {
      lines.push(`- ${note.title}: ${note.note}`);
    });
    lines.push('');
  }

  lines.push('Educational checklist only. It is not legal, customs or tax advice.');
  lines.push('Confirm current requirements and your shipment-specific documents with GlobalVertical before booking.');
  return lines.join('\n');
}

interface DocumentChecklistProps {
  embedded?: boolean;
}

export function DocumentChecklist({ embedded = false }: DocumentChecklistProps) {
  const { scenario } = useScenarioView();
  const completedDocs = useScenarioStore((state) => state.completedDocs);
  const toggleDocument = useScenarioStore((state) => state.toggleDocument);
  const clearDocumentsForScenario = useScenarioStore((state) => state.clearDocumentsForScenario);
  const [statusMessage, setStatusMessage] = useState('');

  const lane = useMemo(() => selectionSummary(scenario), [scenario]);

  const documentIds = useMemo(() => {
    const present = new Set<DocumentId>();
    scenario.steps.forEach((step) => step.documents.forEach((document) => present.add(document)));
    return DOCUMENT_ORDER.filter((document) => present.has(document));
  }, [scenario]);

  const laneDocuments: LaneDocument[] = useMemo(
    () =>
      documentIds.map((id) => {
        const key = `${scenario.id}::${id}`;
        const guidance = getDocumentGuidance(id, scenario);
        return {
          id,
          key,
          checked: Boolean(completedDocs[key]),
          owner: guidance.owner,
          note: guidance.note
        };
      }),
    [completedDocs, documentIds, scenario]
  );

  const checkedCount = laneDocuments.filter((document) => document.checked).length;
  const totalCount = laneDocuments.length;
  const percent = totalCount === 0 ? 0 : Math.round((checkedCount / totalCount) * 100);

  useEffect(() => {
    setStatusMessage('');
  }, [scenario.id]);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(''), 5000);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const handleDownload = () => {
    const twistNotes = scenario.steps
      .filter((step) => step.isCountryTwist)
      .map((step) => ({ title: step.title, note: step.countrySpecific }));
    const text = buildChecklistText(scenario.title, lane, laneDocuments, twistNotes);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `globalvertical-fcl-checklist-${scenario.country.toLowerCase()}-${scenario.tradeTerm.toLowerCase()}-${scenario.serviceScope.toLowerCase()}-${scenario.loadingMode}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setStatusMessage('Checklist download started.');
  };

  const handleSave = () => {
    saveStoredProgress(useScenarioStore.getState());
    setStatusMessage(CHECKLIST_COPY.saveProgress);
  };

  const handleReset = () => {
    clearDocumentsForScenario(scenario.id);
    setStatusMessage(CHECKLIST_COPY.resetDone);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <section
      id={embedded ? undefined : 'documents'}
      className={embedded ? 'docs-section docs-section--embedded' : 'section docs-section'}
      aria-labelledby={embedded ? undefined : 'docs-title'}
      aria-label={embedded ? 'Document checklist for this lane' : undefined}
    >
      {!embedded ? (
        <div className="section-head">
          <div>
            <p className="eyebrow">{CHECKLIST_COPY.eyebrow}</p>
            <h2 id="docs-title" className="section-title">
              {CHECKLIST_COPY.title}
            </h2>
            <p className="section-subtitle">{CHECKLIST_COPY.subtitle}</p>
          </div>
        </div>
      ) : null}

      <div className="docs-layout">
        <aside className="docs-summary surface-card" aria-label="Checklist summary">
          <p className="eyebrow">Current lane</p>
          <h3 className="docs-summary__title">{scenario.title}</h3>
          <p className="docs-summary__filters">
            <span className="docs-summary__filters-label">{CHECKLIST_COPY.laneLabel}</span>
            <strong>{lane}</strong>
          </p>

          <div className="docs-progress">
            <div
              className="docs-progress__ring"
              role="progressbar"
              aria-label="Documents ready for this lane"
              aria-valuemin={0}
              aria-valuemax={totalCount}
              aria-valuenow={checkedCount}
              aria-valuetext={`${checkedCount} of ${totalCount} documents ready`}
              style={{ ['--progress-angle' as string]: `${percent * 3.6}deg` }}
            >
              <span className="docs-progress__value">
                {checkedCount}
                <small>/{totalCount}</small>
              </span>
            </div>
            <div>
              <p className="docs-progress__label">
                {checkedCount} of {totalCount} {CHECKLIST_COPY.progressLabel}
              </p>
              <p className="docs-summary__micro">{checkedCount === totalCount && totalCount > 0 ? CHECKLIST_COPY.allReady : CHECKLIST_COPY.autoSave}</p>
            </div>
          </div>

          <div className="docs-actions">
            <button type="button" className="btn btn--primary btn--full" onClick={handleDownload}>
              <DownloadIcon size={18} />
              {CHECKLIST_COPY.download}
            </button>
            <button type="button" className="btn btn--secondary btn--full" onClick={handlePrint}>
              <PrintIcon size={18} />
              {CHECKLIST_COPY.print}
            </button>
            <div className="docs-actions__row">
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleSave}>
                <SaveIcon size={17} />
                {CHECKLIST_COPY.save}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleReset} disabled={checkedCount === 0}>
                <ReplayIcon size={17} />
                {CHECKLIST_COPY.reset}
              </button>
            </div>
          </div>

          <p className="docs-status" role="status" aria-live="polite">
            {statusMessage}
          </p>
        </aside>

        <div className="docs-list-card surface-card">
          {laneDocuments.length === 0 ? (
            <p className="docs-empty">{CHECKLIST_COPY.empty}</p>
          ) : (
            <ul className="docs-list" aria-label="Documents required for this lane">
              {laneDocuments.map((document) => {
                const master = DOCUMENTS[document.id];
                return (
                  <li key={document.key}>
                    <label className={`doc-row ${document.checked ? 'is-checked' : ''}`}>
                      <input
                        type="checkbox"
                        className="doc-row__input"
                        checked={document.checked}
                        onChange={() => toggleDocument(document.key)}
                      />
                      <span className="doc-check" aria-hidden="true">
                        {document.checked ? <CheckIcon size={16} /> : null}
                      </span>
                      <span className="doc-row__body">
                        <span className="doc-row__head">
                          <span className="doc-row__name">{master.name}</span>
                          <span className="doc-chip">{document.owner}</span>
                        </span>
                        <span className="doc-row__description">{master.description}</span>
                        <span className="doc-row__note">{document.note}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
