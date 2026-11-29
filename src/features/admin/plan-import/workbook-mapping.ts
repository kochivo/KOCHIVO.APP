import type { WorkbookSource } from '@/features/plan-source';
import type { Sheet } from './sheet-values';
import type { PortionUnit } from './nutrition-sheet';
import type { Review } from './import-review-model';
import { findColumn, headerText, nutritionAliases, trainingAliases } from './column-aliases';
import { mappedNutrition, mappedTraining } from './mapped-rows';

export type MappingField = keyof typeof trainingAliases | keyof typeof nutritionAliases;
export type Mapping = {
  sheet: number; header: number; end: number; fields: Partial<Record<MappingField, number>>;
  unit?: PortionUnit; per100: boolean; sectionRows: boolean;
};
export type MappingWorkbook = { sheets: Sheet[]; source: WorkbookSource };

export function detectMapping(sheet: Sheet, kind: Review['kind'], sheetIndex: number): Mapping | null {
  const aliases = kind === 'training' ? trainingAliases : nutritionAliases;
  for (const [header, row] of sheet.rows.entries()) {
    const fields: Mapping['fields'] = {};
    for (const [key, values] of Object.entries(aliases)) {
      const column = findColumn(row, values);
      if (column >= 0) fields[key as MappingField] = column;
    }
    const has = (key: MappingField) => fields[key] !== undefined;
    const unit = /(?:\bg\b|grams|جرام|غرام|الجرامات)/.test(headerText(row[fields.amount ?? -1] ?? '')) ? 'g' : undefined;
    const complete = kind === 'training' ? has('name') && ((has('sets') && has('reps')) || has('combined'))
      : ['name', 'amount', 'kcal', 'protein', 'carbs', 'fat'].every(key => has(key as MappingField)) && (has('unit') || unit);
    if (!complete) continue;
    const last = sheet.rows.findLastIndex(values => values.some(value => value?.trim()));
    return { sheet: sheetIndex, header, end: last, fields, unit, sectionRows: false,
      per100: kind === 'nutrition' && row.some(value => /100\s*g|100\s*جم|100\s*جرام/i.test(value)) };
  }
  return null;
}

export function mapWorkbook(workbook: MappingWorkbook, kind: Review['kind'], mapping: Mapping): Review {
  const sheet = workbook.sheets[mapping.sheet];
  const indexes = Object.values(mapping.fields);
  if (!sheet || !Number.isInteger(mapping.header) || !Number.isInteger(mapping.end) || mapping.header < 0
    || mapping.end <= mapping.header || mapping.end >= sheet.rows.length
    || indexes.some(index => !Number.isInteger(index) || index < 0 || index >= 128)
    || new Set(indexes).size !== indexes.length) throw new Error('invalidMapping');
  const required: MappingField[] = kind === 'nutrition' ? ['name', 'amount', 'kcal', 'protein', 'carbs', 'fat']
    : mapping.fields.combined !== undefined ? ['name', 'combined'] : ['name', 'sets', 'reps'];
  if (required.some(field => mapping.fields[field] === undefined)
    || (kind === 'nutrition' && mapping.fields.unit === undefined && !mapping.unit)) throw new Error('invalidMapping');
  if (kind === 'training') return { kind, plan: mappedTraining(sheet, mapping), source: workbook.source };
  return { kind, plan: mappedNutrition(sheet, mapping), source: workbook.source };
}
