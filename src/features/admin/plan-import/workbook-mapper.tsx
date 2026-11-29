'use client';

import { useState } from 'react';
import { useT } from '@/core/i18n/client';
import { Button } from '@/ui/button';
import { messages } from './mapping/messages';
import { detectMapping, mapWorkbook } from './workbook-mapping';
import type { Mapping, MappingField, MappingWorkbook } from './workbook-mapping';
import type { Review } from './import-review-model';
import type { PortionUnit } from './nutrition-sheet';

const fieldClass = 'min-h-12 w-full min-w-0 rounded-control border border-line bg-surface px-stack text-ink';
const trainingFields: MappingField[] = ['name', 'group', 'sets', 'reps', 'combined', 'rir', 'rest', 'warmup', 'muscle', 'note'];
const nutritionFields: MappingField[] = ['name', 'group', 'amount', 'unit', 'kcal', 'protein', 'carbs', 'fat', 'note'];

function initial(workbook: MappingWorkbook, kind: Review['kind'], sheet = 0): Mapping {
  const selected = workbook.sheets[sheet];
  const detected = selected && detectMapping(selected, kind, sheet);
  return detected || { sheet, header: 0, end: Math.max(1, (selected?.rows.length ?? 1) - 1), fields: {}, per100: false, sectionRows: false };
}

export function WorkbookMapper({ workbook, kind, disabled, onReview }: {
  workbook: MappingWorkbook; kind: Review['kind']; disabled: boolean; onReview: (review: Review) => void;
}) {
  const t = useT(messages);
  const [mapping, setMapping] = useState(() => initial(workbook, kind));
  const [error, setError] = useState('');
  const sheet = workbook.sheets[mapping.sheet];
  const header = sheet?.rows[mapping.header] ?? [];
  const width = Math.max(header.length, ...((sheet?.rows.slice(mapping.header + 1, mapping.header + 6) ?? []).map(row => row.length)));
  const columns = Array.from({ length: width }, (_, index) => index);
  const fields = kind === 'training' ? trainingFields : nutritionFields;
  function update(change: Partial<Mapping>) { setMapping(current => ({ ...current, ...change })); setError(''); }
  function submit() {
    try { onReview(mapWorkbook(workbook, kind, mapping)); setError(''); }
    catch (cause) {
      const detail = cause instanceof Error ? cause.message : '';
      setError(/ · \d+$/.test(detail) ? t('rowError', { value: detail }) : t('invalid'));
    }
  }
  return <form className="glass space-y-card-gap rounded-card p-card" onSubmit={event => { event.preventDefault(); submit(); }}>
    <h2 className="text-lg font-bold">{t('title')}</h2>
    <p className="text-sm text-muted">{t('hint')}</p>
    <fieldset disabled={disabled} className="grid min-w-0 gap-stack">
      <label className="grid gap-inline">{t('sheet')}
        <select className={fieldClass} value={mapping.sheet} onChange={event => { setMapping(initial(workbook, kind, Number(event.target.value))); setError(''); }}>
          {workbook.sheets.map((item, index) => <option key={index} value={index}>{item.name}</option>)}
        </select>
      </label>
      <div className="grid gap-stack sm:grid-cols-2">
        <label className="grid gap-inline">{t('header')}
          <input className={fieldClass} type="number" required min={1} max={sheet?.rows.length ?? 1} value={mapping.header + 1}
            onChange={event => update({ header: Number(event.target.value) - 1, fields: {} })} />
        </label>
        <label className="grid gap-inline">{t('end')}
          <input className={fieldClass} type="number" required min={mapping.header + 2} max={sheet?.rows.length ?? 1} value={mapping.end + 1}
            onChange={event => update({ end: Number(event.target.value) - 1 })} />
        </label>
      </div>
      <div className="grid gap-stack sm:grid-cols-2">
        {fields.map(key => <label key={key} className="grid min-w-0 gap-inline">{t(key === 'unit' ? 'unitColumn' : key)}
          <select className={fieldClass} value={mapping.fields[key] ?? -1} onChange={event => {
            const next = { ...mapping.fields };
            if (Number(event.target.value) < 0) delete next[key]; else next[key] = Number(event.target.value);
            update({ fields: next });
          }}>
            <option value={-1}>{t('none')}</option>
            {columns.map(index => <option key={index} value={index}>{t('column', { n: index + 1, value: (header[index] ?? '').slice(0, 80) })}</option>)}
          </select>
        </label>)}
      </div>
      {kind === 'nutrition' && <>
        <label className="grid gap-inline">{t('unit')}
          <select className={fieldClass} value={mapping.unit ?? ''} onChange={event => update({ unit: (event.target.value || undefined) as PortionUnit | undefined })}>
            <option value="">{t('unset')}</option>
            {(['g', 'ml', 'piece', 'cup'] as const).map(unit => <option key={unit} value={unit}>{t(unit)}</option>)}
          </select>
        </label>
        <label className="grid gap-inline">{t('basis')}
          <select className={fieldClass} value={mapping.per100 ? '100' : 'portion'} onChange={event => update({ per100: event.target.value === '100' })}>
            <option value="portion">{t('portion')}</option><option value="100">{t('per100')}</option>
          </select>
        </label>
      </>}
      <label className="flex min-h-12 items-center gap-stack"><input type="checkbox" checked={mapping.sectionRows}
        onChange={event => update({ sectionRows: event.target.checked })} />{t('sectionRows')}</label>
      <div className="space-y-inline">
        <h3 className="font-semibold">{t('samples')}</h3>
        {(sheet?.rows.slice(mapping.header + 1, Math.min(mapping.end + 1, mapping.header + 4)) ?? []).map((row, index) =>
          <p key={index} className="break-words rounded-control border border-line p-stack text-sm"><bdi>{mapping.header + index + 2}: {row.filter(Boolean).join(' · ')}</bdi></p>)}
        {mapping.end <= mapping.header && <p className="text-muted">{t('empty')}</p>}
      </div>
      <Button type="submit" variant="secondary" block={false}>{t('apply')}</Button>
    </fieldset>
    {error && <p role="alert" className="break-words text-danger">{error}</p>}
  </form>;
}
