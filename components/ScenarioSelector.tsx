'use client';

import { useMemo, useState, type KeyboardEvent } from 'react';
import { SELECTOR_COPY } from '@/lib/copy';
import { COUNTRIES } from '@/lib/countries';
import { useScenarioStore } from '@/lib/store';
import { LOADING_MODES, SERVICE_SCOPES, TRADE_TERMS } from '@/lib/terms';
import {
  LOADING_MODE_CODES,
  SERVICE_SCOPE_CODES,
  TRADE_TERM_CODES,
  type CountryCode,
  type LoadingMode,
  type ServiceScope,
  type TradeTerm
} from '@/lib/types';
import { CountryFlag } from './CountryFlag';
import { CheckIcon, ChevronDownIcon } from './Icons';
import { Sheet } from './Sheet';

type SelectorField = 'tradeTerm' | 'country' | 'serviceScope' | 'loadingMode';
type SelectorValue = TradeTerm | CountryCode | ServiceScope | LoadingMode;

interface PickerOption {
  value: SelectorValue;
  label: string;
  description: string;
  flag?: CountryCode;
}

const FIELD_ORDER: SelectorField[] = ['tradeTerm', 'country', 'serviceScope', 'loadingMode'];

function optionsForField(field: SelectorField): PickerOption[] {
  if (field === 'tradeTerm') {
    return TRADE_TERM_CODES.map((code) => ({
      value: code,
      label: `${code} · ${TRADE_TERMS[code].name}`,
      description: TRADE_TERMS[code].pickerDescription
    }));
  }
  if (field === 'country') {
    return (['CA', 'US', 'AU'] as CountryCode[]).map((code) => ({
      value: code,
      label: COUNTRIES[code].name,
      description: `Arrives via ${COUNTRIES[code].destinationPort}. ${COUNTRIES[code].customsShort} handles the border.`,
      flag: code
    }));
  }
  if (field === 'serviceScope') {
    return SERVICE_SCOPE_CODES.map((code) => ({
      value: code,
      label: `${code} · ${SERVICE_SCOPES[code].name}`,
      description: SERVICE_SCOPES[code].pickerDescription
    }));
  }
  return LOADING_MODE_CODES.map((code) => ({
    value: code,
    label: LOADING_MODES[code].name,
    description: LOADING_MODES[code].pickerDescription
  }));
}

interface Summary {
  long: string;
  short: string;
  flag?: CountryCode;
}

function summaryForField(field: SelectorField, value: SelectorValue): Summary {
  switch (field) {
    case 'tradeTerm':
      return { long: String(value), short: String(value) };
    case 'country':
      return {
        long: COUNTRIES[value as CountryCode].name,
        short: COUNTRIES[value as CountryCode].name,
        flag: value as CountryCode
      };
    case 'serviceScope':
      return { long: String(value), short: String(value) };
    case 'loadingMode': {
      const info = LOADING_MODES[value as LoadingMode];
      return { long: info.name, short: info.chipLabel };
    }
  }
}

function commitSelection(field: SelectorField, value: SelectorValue) {
  const store = useScenarioStore.getState();
  if (field === 'tradeTerm') store.setSelection({ tradeTerm: value as TradeTerm });
  else if (field === 'country') store.setSelection({ country: value as CountryCode });
  else if (field === 'serviceScope') store.setSelection({ serviceScope: value as ServiceScope });
  else store.setSelection({ loadingMode: value as LoadingMode });
}

export function ScenarioSelector() {
  const tradeTerm = useScenarioStore((state) => state.tradeTerm);
  const country = useScenarioStore((state) => state.country);
  const serviceScope = useScenarioStore((state) => state.serviceScope);
  const loadingMode = useScenarioStore((state) => state.loadingMode);
  const [pickerField, setPickerField] = useState<SelectorField | null>(null);

  const currentValues: Record<SelectorField, SelectorValue> = useMemo(
    () => ({ tradeTerm, country, serviceScope, loadingMode }),
    [tradeTerm, country, serviceScope, loadingMode]
  );

  const activeField = pickerField ?? 'tradeTerm';
  const activeOptions = useMemo(() => optionsForField(activeField), [activeField]);
  const activeCopy = SELECTOR_COPY[activeField];

  const handlePickerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-picker-option]'));
    const activeIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (activeIndex < 0) return;
    event.preventDefault();
    const nextIndex = event.key === 'ArrowDown' ? (activeIndex + 1) % buttons.length : (activeIndex - 1 + buttons.length) % buttons.length;
    buttons[nextIndex]?.focus();
  };

  return (
    <>
      <div className="selector-bar-wrap">
        <div className="selector-bar" role="group" aria-label="Shipment lane selectors">
          {FIELD_ORDER.map((field) => {
            const copy = SELECTOR_COPY[field];
            const value = currentValues[field];
            const summary = summaryForField(field, value);
            return (
              <button
                key={field}
                type="button"
                className={`field-chip field-chip--${field}`}
                onClick={() => setPickerField(field)}
                aria-haspopup="dialog"
                aria-expanded={pickerField === field}
                aria-label={`${copy.label}: ${summary.long}. Change ${copy.label.toLowerCase()}.`}
              >
                <span className="field-chip__label">
                  <span className="field-chip__label-full">{copy.label}</span>
                  <span className="field-chip__label-short">{copy.shortLabel}</span>
                </span>
                <span className="field-chip__value">
                  {summary.flag ? <CountryFlag code={summary.flag} className="field-chip__flag" /> : null}
                  <span className="field-chip__value-long">{summary.long}</span>
                  <span className="field-chip__value-short">{summary.short}</span>
                </span>
                <ChevronDownIcon size={16} className="field-chip__chevron" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      <Sheet
        open={pickerField !== null}
        onClose={() => setPickerField(null)}
        titleId="selector-picker-title"
        eyebrow="Change selection"
        title={activeCopy.label}
        description={activeCopy.hint}
        variant="bottom"
        closeLabel={`Close ${activeCopy.label.toLowerCase()} picker`}
        className="selector-sheet"
      >
        <div className="picker-list" role="group" aria-label={activeCopy.label} onKeyDown={handlePickerKeyDown}>
          {activeOptions.map((option) => {
            const selected = currentValues[activeField] === option.value;
            return (
              <button
                key={String(option.value)}
                type="button"
                data-picker-option
                className={`picker-option ${selected ? 'is-selected' : ''}`}
                aria-pressed={selected}
                onClick={() => {
                  commitSelection(activeField, option.value);
                  setPickerField(null);
                }}
              >
                <span className="picker-option__main">
                  {option.flag ? <CountryFlag code={option.flag} className="picker-option__flag" /> : null}
                  <span>
                    <span className="picker-option__label">{option.label}</span>
                    <span className="picker-option__description">{option.description}</span>
                  </span>
                </span>
                <span className="picker-option__radio" aria-hidden="true">
                  {selected ? <CheckIcon size={16} /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </Sheet>
    </>
  );
}
