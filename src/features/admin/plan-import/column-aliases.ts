export function headerText(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/×/g, 'x')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function findColumn(row: string[], aliases: readonly string[]) {
  const accepted = new Set(aliases.map(headerText));
  const matches = Array.from(row, (value, index) => {
    const parts = (value ?? '').split(/[|\n•]/).map(headerText);
    return parts.some(part => accepted.has(part)) ? index : -1;
  }).filter(index => index >= 0);
  return matches.length === 1 ? matches[0] ?? -1 : -1;
}

export const trainingAliases = {
  name: ['التمرين', 'اسم التمرين', 'الحركة', 'exercise', 'exercise name', 'movement', 'name'],
  sets: ['المجاميع الفعلية', 'المجاميع', 'المجموعات', 'مجموعات', 'sets', 'working sets', 'work sets'],
  reps: ['العدات', 'التكرارات', 'التكرارات المستهدفة', 'reps', 'repetitions', 'target reps', 'rep range'],
  combined: ['sets x reps', 'sets reps', 'المجموعات x التكرارات'],
  rir: ['rir', 'reps in reserve', 'العدات المتبقية', 'التكرارات المتبقية'],
  rest: ['الراحة', 'الراحة بالثواني', 'rest', 'rest seconds', 'rest sec', 'rest s', 'rest time', 'rest period'],
  warmup: ['مجاميع التسخين', 'مجموعات التسخين', 'warmup sets', 'warm up sets', 'warmup'],
  note: ['ملاحظات خاصة', 'ملاحظات', 'ملاحظة', 'notes', 'note', 'instructions'],
  muscle: ['العضلة', 'العضلة المستهدفة', 'muscle', 'target muscle', 'muscle group'],
  group: ['اليوم', 'يوم', 'اسم اليوم', 'الحصة', 'day', 'training day', 'session', 'workout day'],
} as const;

export const nutritionAliases = {
  name: ['الصنف', 'اسم الصنف', 'الطعام', 'الاكلة', 'food', 'food name', 'item', 'name'],
  amount: ['الكمية', 'الوزن', 'الجرامات', 'الكمية بالجرام', 'amount', 'quantity', 'quantity g', 'weight', 'weight g', 'grams'],
  unit: ['الوحدة', 'وحدة القياس', 'unit', 'units', 'portion unit'],
  kcal: ['السعرات', 'سعرات', 'السعرات الحرارية', 'kcal', 'calories', 'energy', 'calories per 100g', 'kcal 100g'],
  protein: ['بروتين', 'البروتين', 'protein', 'protein g', 'protein per 100g'],
  carbs: ['كارب', 'الكارب', 'الكربوهيدرات', 'carbs', 'carbohydrates', 'carbs g', 'carbs per 100g'],
  fat: ['دهون', 'الدهون', 'fat', 'fats', 'fat g', 'fat per 100g'],
  note: ['ملاحظات', 'ملاحظة', 'notes', 'note', 'brand', 'الماركة'],
  group: ['الوجبة', 'اسم الوجبة', 'وجبة', 'meal', 'meal name'],
} as const;
