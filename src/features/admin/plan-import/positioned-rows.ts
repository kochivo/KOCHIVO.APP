export function positionedRows(entries: { row: string | null; values: string[] }[]) {
  const result: string[][] = [];
  for (const entry of entries) {
    const number = entry.row === null ? result.length + 1 : Number(entry.row);
    if (!Number.isInteger(number) || number <= result.length) throw new Error('invalidFile');
    if (number > 1500) throw new Error('fileSize');
    while (result.length < number - 1) result.push([]);
    result.push(Array.from(entry.values, value => value ?? ''));
  }
  return result;
}
