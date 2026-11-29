# Flexible Plan Import Implementation Plan

> For agentic workers: use executing-plans to implement these tasks in order. After local verification, the owner explicitly requested publication; release only the scoped changes through staging.

**Goal:** Import Ahmed's actual workbook and make unfamiliar tabular XLSX layouts reviewable through explicit field mapping.

**Architecture:** Normalize sparse Excel rows at the reader boundary, discover headers without depending on fixed worksheet names, and route unfamiliar layouts into a client-side mapper. Canonical parsers and the current validated server import remain the only persistence path. Full source tabs remain attached to the saved plan.

**Tech Stack:** Existing TypeScript, React, browser XML/ZIP APIs, Zod and Vitest; no new packages.

**Spec:** `docs/tasks/FLEXIBLE-PLAN-IMPORT.md`.

## Global Constraints
- Every source file stays within 250 lines and all visible copy lives in messages.ts in ar, arStd and en.
- Follow AGENTS.md, ARCHITECTURE.md and DESIGN.md; preserve RTL, tokens and 48px touch targets.
- Never touch environment files, dependencies, unrelated changes or deployed player data.
- Do not fabricate missing values or hide discarded rows.

## Review Focus
- Sparse and merged cells must not throw during header discovery.
- Bilingual, renamed, reordered and Arabic-digit headers must remain identifiable.
- Multiple worksheets can have different headers; mapping must be explicit for the selected sheet.
- Optional fields may be absent, but required targets cannot silently default.
- Different weekly prescriptions must stay distinguishable and source data must remain accessible.

## Task 1: Real reader regression
- [x] Add a sparse-row regression that fails before the fix.
- [x] Normalize rows and make header discovery defensive.
- [x] Run the real supplied workbook through the browser reader using a local QA harness.

## Task 2: Layout discovery
- [x] Test arbitrary tab names, header aliases, column orders and omitted optional fields.
- [x] Implement bounded header discovery and preserve the established specialized layouts.
- [x] Return useful diagnostics rather than an undifferentiated format error.

## Task 3: Explicit mapping
- [x] Test mapping for training and nutrition, missing required fields and invalid values.
- [x] Implement worksheet/header/field selectors with sample rows and a rebuild-preview action.
- [x] Keep the source workbook unchanged and save through the existing server validation.

## Task 4: Verification and release
- [x] Verify the actual workbook and an unfamiliar layout through interactive mapping in the browser.
- [x] Run check/build/perf and review the scoped diff.
- [ ] Publish these changes through staging under the owner's explicit authorization and verify production.

## Execution notes
- The actual Ahmed workbook passed the browser reader: four matching weeks, four days, 29 exercises and 52 sets. All nine original worksheets remain attached.
- Interactive mapping was exercised in the browser with unfamiliar nutrition headers and per-100g values. Unknown units or incomplete rows remain errors.
- Review findings corrected: unnamed prescription rows, malformed combined set/repetition targets and bypassing the differing-week block.
- KO placement is separately scoped by `docs/tasks/KO-PANEL-POSITION.md`.
- Final independent review found no remaining actionable issues. Focused review checks: 5 files / 31 tests passed.
- Final `npm run check`: exit 0, 1,167 files and 7,336 tests passed; one file/test skipped. Release audit: zero findings.
- Final `npm run build`: exit 0, compiled successfully and all 99 static pages generated. Post-build performance budget: one test passed.
- At the end of local verification, changes were uncommitted and unpublished under AGENTS.md. The owner subsequently authorized publication. The standard Git index stays untouched; scoped comparison and release use a separate temporary index.

## Changed files
- `read-workbook.ts`: use dense cells and the actual Excel row positions.
- `positioned-rows.ts`, `positioned-rows.test.ts`: bounded row expansion and sparse/invalid-index regressions.
- `column-aliases.ts`: unique Arabic/English header matching.
- `training-columns.ts`: canonical mapping and combined prescription validation.
- `training-values.ts`: Arabic digits, repetition ranges and rest durations.
- `training-sheet.ts`: arbitrary tab discovery, optional RIR, day grouping and incomplete-row rejection.
- `workbook-mapping.ts`: bounded manual mapping and generic nutrition discovery.
- `mapped-rows.ts`: convert selected data without silently dropping incomplete prescriptions.
- `workbook-mapper.tsx`: worksheet, header, range, column and nutrition-basis controls with sample rows.
- `prepare-workbook.ts`: separate source reading from automatic review and mapping fallback.
- `plan-import-screen.tsx`: mapping flow, protected differing-week errors and confirmed food conversion.
- `nutrition-sheet.ts`: optional per-100g basis in the review model.
- `import-review-model.ts`: calculate serving nutrition from confirmed weights.
- `nutrition-preview.tsx`: label per-100g nutrition before saving.
- `messages.ts`, `mapping/messages.ts`: Egyptian Arabic, standard Arabic and English copy.
- `plan-import.test.ts`, `layout-discovery.test.ts`: sparse headers, reordered columns, explicit mappings and data-loss regressions.
- `ko-panel.tsx`: align captain desktop chat with the end-side launcher.
- `ko-widget.tsx`: align loading/error fallback and preserve the sheet surface contract.
- `panel.test.ts`: Arabic/English captain and player placement regressions.
- Task cards: `docs/tasks/FLEXIBLE-PLAN-IMPORT.md` and `docs/tasks/KO-PANEL-POSITION.md`.
