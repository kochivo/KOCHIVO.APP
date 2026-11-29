import { workbookSourceSchema } from '@/features/plan-source';
import { readWorkbook } from './read-workbook';
import { hasNutritionHeader, parseNutritionSheet } from './nutrition-sheet';
import { parseTrainingSheets } from './training-sheet';
import type { Review } from './import-review-model';
import { detectMapping, mapWorkbook } from './workbook-mapping';
import type { MappingWorkbook } from './workbook-mapping';

export async function readImportWorkbook(file: File): Promise<MappingWorkbook> {
  const sheets = await readWorkbook(file);
  const source = workbookSourceSchema.safeParse({
    fileName: file.name, sheets: sheets.map(sheet => ({ name: sheet.name, rows: sheet.displayRows ?? sheet.rows })),
  });
  if (!source.success) throw new Error('fileSize');
  return { sheets, source: source.data };
}

export function reviewImportWorkbook(workbook: MappingWorkbook, kind: Review['kind']): Review {
  const { sheets, source } = workbook;
  if (kind === 'training') return { kind, plan: parseTrainingSheets(sheets), source };
  const matches = sheets.filter(sheet => hasNutritionHeader(sheet.rows));
  if (matches.length === 1 && matches[0]) return { kind, plan: parseNutritionSheet(matches[0].rows), source };
  const mappings = sheets.flatMap((sheet, index) => {
    const mapping = detectMapping(sheet, kind, index);
    return mapping ? [mapping] : [];
  });
  if (mappings.length !== 1 || !mappings[0]) throw new Error('unknownFormat');
  return mapWorkbook(workbook, kind, mappings[0]);
}

export async function prepareWorkbook(file: File, kind: Review['kind']): Promise<Review> {
  return reviewImportWorkbook(await readImportWorkbook(file), kind);
}
