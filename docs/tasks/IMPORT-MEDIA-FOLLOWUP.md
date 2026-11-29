# Import review and coach media

Requested by the owner: explain food weight conversions and let captains complete imported foods/exercises with images and exercise videos.

## Files
- `src/features/admin/plan-import/*`: support the supplied Ahmed workbook layouts, decimal targets, cups and clear conversion labels.
- `src/features/captain-workspace/library/*`: exercise image/video selection, preview and tests.
- `src/features/captain-workspace/training/data/editor-actions.ts`: save an owned image path without discarding existing images.
- `src/features/captain-workspace/training/{exercise-row,day-rail}.tsx`, related tests/messages and `src/features/meal-plans/components/editor/food-row.tsx`: open media editing from a plan row and display desktop days vertically.
- Existing `custom-exercise.tsx` navigation, program exercise read projection, and meal-plan photo editor / v11 row view and messages: expose media actions in the exact screens shown by the owner.
- `training-editor.tsx` and `day-exercises.tsx`: consistent desktop rail and immediate media refresh inside the draft.
- Exercise media save/cleanup modules and tests: edit media without revalidating imported metadata, preview local videos, remove superseded owned uploads after successful saves.
- `src/features/meal-plans/data/custom-food.ts` and `custom-food-photo.ts`: photo-only save preserving nutrition and household units.
- Meal-plan `hooks/use-food-photo.ts`: shared display-only photo state for duplicate food rows, cleared by the existing session resource reset.
- `supabase/migrations/0171_captain_exercise_media.sql` and `supabase/tests/captain-exercise-media.test.ts`: owner-only uploads to the existing public exercise illustration bucket.

## Validation
Unit tests for conversions, uploads and ownership, database RLS tests, then `npm run check` and `npm run build`.

## Out of scope
Changing source workbook values, guessing food weights, altering unrelated working-tree changes, or assigning a plan to a player.
