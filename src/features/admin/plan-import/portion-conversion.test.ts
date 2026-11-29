import { expect, it } from 'vitest';
import { portionGramsPerUnit } from './import-review-model';

it('converts a readable 100 ml weight into a per-ml factor without changing pieces or grams', () => {
  const form = new FormData();
  form.set('ml:Milk', '103');
  form.set('piece:Egg', '50');
  expect(portionGramsPerUnit(form, { name: 'Milk', note: '', unit: 'ml' })).toBe(1.03);
  expect(portionGramsPerUnit(form, { name: 'Egg', note: '', unit: 'piece' })).toBe(50);
  expect(portionGramsPerUnit(form, { name: 'Rice', note: '', unit: 'g' })).toBe(1);
});
