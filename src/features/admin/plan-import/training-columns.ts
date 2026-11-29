import { findColumn, trainingAliases } from './column-aliases';

export function trainingColumns(row: string[]) {
  const columns = Object.fromEntries(Object.entries(trainingAliases).map(([field, aliases]) => [field, findColumn(row, aliases)])) as Record<keyof typeof trainingAliases, number>;
  return columns.name >= 0 && ((columns.sets >= 0 && columns.reps >= 0) || columns.combined >= 0) ? columns : null;
}

export function canonicalTrainingRow(row: string[], columns: NonNullable<ReturnType<typeof trainingColumns>>) {
  const value = (index: number) => index < 0 ? '' : row[index] ?? '';
  const canonical: string[] = [];
  canonical[0] = value(columns.group);
  canonical[1] = value(columns.name);
  canonical[2] = value(columns.sets);
  canonical[3] = value(columns.rir);
  canonical[4] = value(columns.reps);
  canonical[5] = value(columns.warmup);
  canonical[10] = value(columns.rest);
  canonical[13] = value(columns.note);
  canonical[27] = columns.muscle < 0 ? row[27] ?? '' : value(columns.muscle);
  if (columns.combined >= 0 && (columns.sets < 0 || columns.reps < 0)) {
    const combined = value(columns.combined).replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15)).match(/^\s*(\d+)\s*[x×*]\s*(.+)\s*$/i);
    if (value(columns.combined).trim() && !combined) throw new Error('invalidNumber');
    canonical[2] = combined?.[1] ?? '';
    canonical[4] = combined?.[2] ?? '';
  }
  return canonical;
}
