import { trainingAliases } from './column-aliases';
import { parseNutritionSheet } from './nutrition-sheet';
import type { NutritionSheet } from './nutrition-sheet';
import { parseTrainingSheets } from './training-sheet';
import type { Sheet } from './sheet-values';
import type { Mapping, MappingField } from './workbook-mapping';

function dataRows(sheet: Sheet, mapping: Mapping) {
  const header = sheet.rows[mapping.header] ?? [];
  return sheet.rows.slice(mapping.header + 1, mapping.end + 1).map((row, offset) => ({
    row, line: mapping.header + offset + 2,
  })).filter(({ row }) => {
    const columns = Object.values(mapping.fields);
    return columns.some(index => row[index]?.trim()) && !columns.every(index => (row[index] ?? '') === (header[index] ?? ''));
  });
}

function value(row: string[], mapping: Mapping, field: MappingField) {
  return (row[mapping.fields[field] ?? -1] ?? '').trim();
}

export function mappedNutrition(sheet: Sheet, mapping: Mapping): NutritionSheet {
  const meals: NutritionSheet['meals'] = [];
  let group = sheet.name;
  for (const { row, line } of dataRows(sheet, mapping)) {
    const get = (key: MappingField) => value(row, mapping, key);
    const name = get('name');
    if (mapping.sectionRows && name && ['amount', 'kcal', 'protein', 'carbs', 'fat'].every(key => !get(key as MappingField))) {
      group = name;
      continue;
    }
    group = get('group') || group;
    try {
      const parsed = parseNutritionSheet([
        ['', 'Food', 'Amount', 'Unit', 'Macros'], [`MEAL 1 | ${group}`],
        ['', name, get('amount'), mapping.fields.unit === undefined ? mapping.unit ?? '' : get('unit'), get('kcal'), get('protein'), get('carbs'), get('fat'), get('note')],
        ['MEAL TOTAL'],
      ]);
      const item = parsed.meals[0]?.items[0];
      if (!item) throw new Error('invalidMeal');
      let meal = meals.at(-1);
      if (!meal || meal.name !== group) { meal = { name: group, items: [] }; meals.push(meal); }
      meal.items.push({ ...item, per100: mapping.per100 });
    } catch { throw new Error(`${sheet.name} · ${line}`); }
  }
  if (!meals.length || meals.length > 12 || meals.some(meal => meal.items.length > 24)) throw new Error('invalidMapping');
  return { meals, targets: null, water: null, invalidWater: false };
}

export function mappedTraining(sheet: Sheet, mapping: Mapping) {
  const keys = (Object.keys(trainingAliases) as (keyof typeof trainingAliases)[])
    .filter(key => key === 'group' || mapping.fields[key] !== undefined);
  const header = keys.map(key => trainingAliases[key][0]);
  const rows: string[][] = [header];
  let group = sheet.name;
  const days: ReturnType<typeof parseTrainingSheets>['days'] = [];
  for (const { row, line } of dataRows(sheet, mapping)) {
    const get = (key: MappingField) => value(row, mapping, key);
    if (mapping.sectionRows && get('name') && !get('sets') && !get('reps') && !get('combined')) {
      group = get('name');
      continue;
    }
    group = get('group') || group;
    const canonical = keys.map(key => key === 'group' ? group : get(key));
    try {
      // Each source row must be an exercise; a malformed row cannot become a day heading.
      if (!get('name') || (!get('combined') && (!get('sets') || !get('reps')))) throw new Error('invalidNumber');
      const parsed = parseTrainingSheets([{ name: sheet.name, rows: [...rows, canonical] }]);
      const exercise = parsed.days[0]?.exercises[0];
      if (!exercise) throw new Error('invalidDay');
      let day = days.at(-1);
      if (!day || day.name !== group) { day = { name: group, exercises: [], warmup: [] }; days.push(day); }
      day.exercises.push(exercise);
    } catch { throw new Error(`${sheet.name} · ${line}`); }
  }
  if (!days.length || days.length > 14 || days.some(day => day.exercises.length > 30)) throw new Error('invalidMapping');
  return { weeks: 1, days };
}
