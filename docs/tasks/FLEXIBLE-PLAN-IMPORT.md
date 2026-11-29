# Flexible plan import

## Owner request
The actual Ahmed training workbook still fails in the browser. Support different spreadsheet layouts and offer a reviewable column mapping instead of a generic rejection.

## Files
- `src/features/admin/plan-import/*`: reader, header discovery, parsers, mapping UI, diagnostics, messages and tests.
- `docs/superpowers/plans/2026-11-29-flexible-plan-import.md`: execution plan.
- `output/import-browser-qa/*`: temporary local browser verification harness, not release content.

## Requirements
- Reproduce with the supplied XLSX using the real browser reader, including empty and merged cells.
- Preserve the complete source workbook and its original displayed values.
- Detect familiar layouts across arbitrary worksheet names and column order.
- Provide explicit worksheet/header/column mapping for unfamiliar tabular layouts.
- Never invent missing exercise targets, food quantities, units or nutrition. Show an actionable error or review field.
- Keep existing week comparison and source-only notes; do not silently flatten different weekly prescriptions.
- Keep bounded file sizes and all current server-side validation and access checks.
- No dependencies or schema changes. Existing unrelated work stays untouched.

## Checks
Unit regressions, actual browser import, `npm run check`, `npm run build`, then hand off for reviewer publication through staging. No agent commits or pushes.
