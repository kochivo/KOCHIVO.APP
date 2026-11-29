export function trainingColumns(row: string[]) {
  const find = (pattern: RegExp) => row.findIndex(value => pattern.test(value.trim()));
  const columns = {
    name: find(/^(التمرين|exercise)$/i), sets: find(/^(المجاميع الفعلية|sets|working sets)$/i),
    rir: find(/^RIR$/i), reps: find(/^(العدات|التكرارات المستهدفة|reps|target reps)$/i),
    warmup: find(/^(مجاميع التسخين|warm.?up sets)$/i),
    rest: find(/^(الراحة|rest)$/i), note: find(/^(ملاحظات خاصة|notes)$/i), muscle: find(/^(العضلة|muscle)$/i),
  };
  return [columns.name, columns.sets, columns.rir, columns.reps].every(index => index >= 0) ? columns : null;
}

export function canonicalTrainingRow(row: string[], columns: NonNullable<ReturnType<typeof trainingColumns>>) {
  const value = (index: number) => index < 0 ? '' : row[index] ?? '';
  const canonical: string[] = [];
  canonical[1] = value(columns.name);
  canonical[2] = value(columns.sets);
  canonical[3] = value(columns.rir);
  canonical[4] = value(columns.reps);
  canonical[5] = value(columns.warmup);
  canonical[10] = value(columns.rest);
  canonical[13] = value(columns.note);
  canonical[27] = columns.muscle < 0 ? row[27] ?? '' : value(columns.muscle);
  return canonical;
}
