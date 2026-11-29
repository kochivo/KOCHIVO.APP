import { expect, it } from 'vitest';
import { importPayload } from './import-payload';
import { importRows } from './import-rows';

it('saves confirmed cup portions with their label and rounds only daily targets', () => {
  const input = importPayload.parse({
    id: '019ab901-1000-7000-8000-000000000001', captainId: '019ab901-1000-7000-8000-000000000002',
    title: 'Ahmed diet', kind: 'nutrition', water: null,
    source: { fileName: 'Diet.xlsx', sheets: [{ name: 'Diet', rows: [['1997.3', '1.2 cups']] }] },
    targets: { kcal: 1997.3, protein: 175.1, carbs: 178.6, fat: 55.8 },
    meals: [{ name: 'Dinner', items: [{
      name: 'Cottage cheese', amount: 1.2, unit: 'cup', gramsPerUnit: 200,
      kcal: 181.4, protein: 26.1, carbs: 16.8, fat: 0.7,
    }] }],
  });
  expect(importRows(input, '', 'fingerprint')).toMatchObject({
    targets: { kcal: 1997, protein: 175, carbs: 179, fat: 56 },
    source: { sheets: [{ rows: [['1997.3', '1.2 cups']] }] },
    meals: [{ items: [{
      grams: 240, unit: 'piece', kcal: 75.6,
      units: [{ key: 'piece', name_ar: 'كوب', name_en: 'cup', grams: 200 }],
    }] }],
  });
});
