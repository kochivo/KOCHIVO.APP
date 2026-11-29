import { expect, it } from 'vitest';
import { positionedRows } from './positioned-rows';

it('preserves Excel row numbers and densifies sparse cells for header selection and diagnostics', () => {
  const values: string[] = []; values[2] = 'Exercise';
  expect(positionedRows([{ row: '3', values }, { row: '5', values: ['Press'] }]))
    .toEqual([[], [], ['', '', 'Exercise'], [], ['Press']]);
});

it('keeps bounded row counts and rejects duplicate, descending and malformed indexes', () => {
  expect(() => positionedRows([{ row: '1501', values: [] }])).toThrow('fileSize');
  for (const row of ['0', '-1', '1.5', 'no', '']) expect(() => positionedRows([{ row, values: [] }])).toThrow('invalidFile');
  expect(() => positionedRows([{ row: '2', values: [] }, { row: '2', values: [] }])).toThrow('invalidFile');
  expect(positionedRows([{ row: null, values: ['A'] }, { row: null, values: ['B'] }])).toEqual([['A'], ['B']]);
});
