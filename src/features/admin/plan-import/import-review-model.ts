import type { NutritionSheet, SheetFood } from './nutrition-sheet';
import type { TrainingSheet } from './training-sheet';
import type { WorkbookSource } from '@/features/plan-source';

export type Review = ({ kind: 'nutrition'; plan: NutritionSheet } | { kind: 'training'; plan: TrainingSheet }) & { source: WorkbookSource };
export const portionName = (row: Pick<SheetFood, 'name' | 'note'>) => row.note ? `${row.name} (${row.note})` : row.name;
export const portionKey = (row: Pick<SheetFood, 'unit' | 'name' | 'note'>) => `${row.unit}:${portionName(row)}`;

export function portionGramsPerUnit(form: FormData, row: Pick<SheetFood, 'name' | 'note' | 'unit'>) {
  if (row.unit === 'g') return 1;
  const weight = reviewNumber(form, portionKey(row));
  return row.unit === 'ml' ? weight / 100 : weight;
}

export function mappedFood(row: SheetFood, gramsPerUnit: number) {
  const factor = row.per100 ? row.amount * gramsPerUnit / 100 : 1;
  return { ...row, name: portionName(row), gramsPerUnit,
    kcal: row.kcal * factor, protein: row.protein * factor, carbs: row.carbs * factor, fat: row.fat * factor };
}

export function conversionFoods(plan: NutritionSheet) {
  return Array.from(new Map(plan.meals.flatMap(meal => meal.items
    .filter(food => food.unit !== 'g').map(food => [portionKey(food), food]))).values());
}

export function reviewNumber(form: FormData, field: string) {
  const value = form.get(field);
  return typeof value === 'string' && value.trim() ? Number(value) : NaN;
}
