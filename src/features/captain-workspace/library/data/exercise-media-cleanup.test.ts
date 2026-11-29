import { expect, it, vi } from 'vitest';
import { cleanupExerciseMedia } from './exercise-media-cleanup';

const key = 'captain/01900000-0000-7000-8000-000000000001.jpg';
function fixture(referenced = false) {
  const remove = vi.fn(async () => ({ error: null }));
  const client = {
    storage: { from: () => ({ remove, getPublicUrl: (path: string) => ({ data: { publicUrl: `https://example.com/storage/v1/object/public/exercise-media/${path}` } }) }) },
    from: () => ({ select: () => ({ eq: () => ({ limit: async () => ({ data: referenced ? [{ id: 'other' }] : [], error: null }) }) }) }),
  } as unknown as Parameters<typeof cleanupExerciseMedia>[0];
  return { client, remove };
}
it('removes a superseded owned image after saving but preserves reused and seed images', async () => {
  const next = { media_path: null, video_url: null };
  const own = { media_path: `exercise-media/${key}`, video_url: null };
  const first = fixture();
  await cleanupExerciseMedia(first.client, 'captain', own, next);
  expect(first.remove).toHaveBeenCalledWith([key]);
  const shared = fixture(true);
  await cleanupExerciseMedia(shared.client, 'captain', own, next);
  expect(shared.remove).not.toHaveBeenCalled();
  await cleanupExerciseMedia(shared.client, 'captain', { media_path: 'exercise-media/0001.gif', video_url: null }, next);
  expect(shared.remove).not.toHaveBeenCalled();
});
it('removes only uploaded videos from the same storage origin', async () => {
  const first = fixture(), next = { media_path: null, video_url: null };
  await cleanupExerciseMedia(first.client, 'captain', { media_path: null,
    video_url: `https://external.example/storage/v1/object/public/exercise-media/${key}` }, next);
  expect(first.remove).not.toHaveBeenCalled();
  await cleanupExerciseMedia(first.client, 'captain', { media_path: null,
    video_url: `https://example.com/storage/v1/object/public/exercise-media/${key}` }, next);
  expect(first.remove).toHaveBeenCalledWith([key]);
});
