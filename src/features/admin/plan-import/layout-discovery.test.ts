import { expect, it } from 'vitest';
import { parseTrainingSheets } from './training-sheet';
import { detectMapping, mapWorkbook } from './workbook-mapping';
import { mappedFood } from './import-review-model';

it('reads a renamed worksheet, bilingual headers, Arabic digits and omitted RIR', () => {
  const result = parseTrainingSheets([{ name: 'برنامج أحمد', rows: [
    ['Day', 'Exercise Name | اسم التمرين', 'Sets', 'Target Reps', 'Rest (seconds)', 'Notes'],
    ['Push', 'Press', '٣', '٨ إلى ١٢', '1:30', 'Slow descent'],
    ['', 'Fly', '2', '10–12', '90 sec', ''],
    ['Pull', 'Row', '2', '10', '2 min', ''],
  ] }]);
  expect(result).toMatchObject({ weeks: 1, days: [
    { name: 'Push', exercises: [{ sets: 3, repsMin: 8, repsMax: 12, rest: 90, rirs: [null, null, null] }, { name: 'Fly' }] },
    { name: 'Pull', exercises: [{ name: 'Row', rest: 120 }] },
  ] });
});

it('maps unfamiliar nutrition columns explicitly and preserves per-100g values until weights are confirmed', () => {
  const sheets = [{ name: 'أكل', rows: [['A', 'B', 'C', 'D', 'E', 'F', 'G'], ['Rice', '200', '130', '3', '28', '1', 'Lunch']] }];
  const source = { fileName: 'food.xlsx', sheets };
  const review = mapWorkbook({ sheets, source }, 'nutrition', {
    sheet: 0, header: 0, end: 1, fields: { name: 0, amount: 1, kcal: 2, protein: 3, carbs: 4, fat: 5, group: 6 },
    unit: 'g', per100: true, sectionRows: false,
  });
  expect(review.source).toBe(source);
  if (review.kind !== 'nutrition') throw new Error('Wrong kind');
  const food = review.plan.meals[0]?.items[0];
  if (!food) throw new Error('Missing food');
  expect(food).toMatchObject({ amount: 200, kcal: 130, per100: true });
  expect(mappedFood(food, 1)).toMatchObject({ kcal: 260, protein: 6, carbs: 56, fat: 2, gramsPerUnit: 1 });
});

it('detects reordered nutrition headers without relying on a worksheet name', () => {
  const mapping = detectMapping({ name: 'Sheet9', rows: [[], ['Meal', 'Fat', 'Food name', 'Quantity (g)', 'Carbs', 'Protein', 'Calories'],
    ['Breakfast', '1', 'Rice', '100', '28', '3', '130']] }, 'nutrition', 0);
  expect(mapping).toMatchObject({ header: 1, unit: 'g', fields: { name: 2, amount: 3, kcal: 6, protein: 5, carbs: 4, fat: 1, group: 0 } });
});

it('reports an incomplete row instead of silently dropping a food', () => {
  const sheets = [{ name: 'Diet', rows: [['Food', 'Amount', 'Unit', 'Kcal', 'Protein', 'Carbs', 'Fat'], ['Rice', '', 'g', '130', '3', '28', '1']] }];
  expect(() => mapWorkbook({ sheets, source: { fileName: 'diet.xlsx', sheets } }, 'nutrition', {
    sheet: 0, header: 0, end: 1, fields: { name: 0, amount: 1, unit: 2, kcal: 3, protein: 4, carbs: 5, fat: 6 }, sectionRows: false, per100: false,
  })).toThrow(/Diet.*2/);
});

it('requires the mapped unit column even when a fallback unit was selected', () => {
  const sheets = [{ name: 'Diet', rows: [['Food', 'Amount', 'Unit', 'Kcal', 'Protein', 'Carbs', 'Fat'], ['Rice', '100', '', '130', '3', '28', '1']] }];
  expect(() => mapWorkbook({ sheets, source: { fileName: 'diet.xlsx', sheets } }, 'nutrition', {
    sheet: 0, header: 0, end: 1, fields: { name: 0, amount: 1, unit: 2, kcal: 3, protein: 4, carbs: 5, fat: 6 }, unit: 'g', sectionRows: false, per100: false,
  })).toThrow('Diet · 2');
});

it('does not select an ambiguous name column automatically', () => {
  expect(detectMapping({ name: 'Sheet', rows: [['Food', 'Food', 'Amount', 'Unit', 'Kcal', 'Protein', 'Carbs', 'Fat']] }, 'nutrition', 0)).toBeNull();
});

it('maps unfamiliar training columns, combined targets and explicit day headings', () => {
  const sheets = [{ name: 'Session', rows: [['A', 'B', 'C'], ['Push'], ['Press', '٣×٨-١٠', '1:30'], ['Pull'], ['Row', '2x10', '90']] }];
  const result = mapWorkbook({ sheets, source: { fileName: 'training.xlsx', sheets } }, 'training', {
    sheet: 0, header: 0, end: 4, fields: { name: 0, combined: 1, rest: 2 }, per100: false, sectionRows: true,
  });
  expect(result).toMatchObject({ kind: 'training', plan: { weeks: 1, days: [
    { name: 'Push', exercises: [{ name: 'Press', sets: 3, repsMin: 8, repsMax: 10, rest: 90 }] },
    { name: 'Pull', exercises: [{ name: 'Row', sets: 2, repsMin: 10 }] },
  ] } });
});

it('rejects a name-only row unless section headings are explicitly enabled', () => {
  const sheets = [{ name: 'Session', rows: [['A', 'B', 'C'], ['Press', '2', '8'], ['Incomplete']] }];
  expect(() => mapWorkbook({ sheets, source: { fileName: 'training.xlsx', sheets } }, 'training', {
    sheet: 0, header: 0, end: 2, fields: { name: 0, sets: 1, reps: 2 }, per100: false, sectionRows: false,
  })).toThrow('Session · 3');
});

it('does not reinterpret malformed combined targets as a legacy week day heading', () => {
  expect(() => parseTrainingSheets([{ name: 'Week 1', rows: [
    ['Exercise', 'Sets x Reps'], ['Press', '3 by 8'], ['Fly', '3x10'],
  ] }])).toThrow('invalidNumber');
});

it('does not silently discard unnamed exercise prescriptions during automatic discovery', () => {
  expect(() => parseTrainingSheets([{ name: 'Day 1', rows: [
    ['Day', 'Exercise', 'Sets', 'Reps'], ['Push', 'Press', '3', '8'], ['Push', '', '4', '10'],
  ] }])).toThrow('Day 1 · 3');
  expect(() => parseTrainingSheets([{ name: 'Day 1', rows: [
    ['Exercise', 'Sets', 'Reps'], ['Press', '3', '8'], ['Missing targets'], ['Row', '4', '10'],
  ] }])).toThrow('Day 1 · 3');
});

it('rejects duplicate columns and out-of-range selections', () => {
  const sheets = [{ name: 'Session', rows: [['A', 'B', 'C'], ['Press', '2', '8']] }];
  const mapping = { sheet: 0, header: 0, end: 1, fields: { name: 0, sets: 1, reps: 1 }, per100: false, sectionRows: false };
  const workbook = { sheets, source: { fileName: 'training.xlsx', sheets } };
  expect(() => mapWorkbook(workbook, 'training', mapping)).toThrow('invalidMapping');
  expect(() => mapWorkbook(workbook, 'training', { ...mapping, end: 100 })).toThrow('invalidMapping');
});

it('skips repeated headers and blank rows but retains zero nutrition', () => {
  const header = ['Food', 'Amount', 'Unit', 'Kcal', 'Protein', 'Carbs', 'Fat'];
  const sheets = [{ name: 'Diet', rows: [header, ['Water', '100', 'g', '0', '0', '0', '0'], [], header] }];
  const first = sheets[0];
  if (!first) throw new Error('Missing sheet');
  const mapping = detectMapping(first, 'nutrition', 0);
  if (!mapping) throw new Error('Missing mapping');
  expect(mapWorkbook({ sheets, source: { fileName: 'diet.xlsx', sheets } }, 'nutrition', mapping))
    .toMatchObject({ plan: { meals: [{ items: [{ name: 'Water', kcal: 0, protein: 0 }] }] } });
});
