import { beforeEach, expect, it, vi } from 'vitest';
import { saveExerciseWithMedia } from './data/exercise-media';
const state = vi.hoisted(() => ({ upload: vi.fn(), remove: vi.fn(), save: vi.fn() }));
vi.mock('../training/data/editor-actions', () => ({ saveCustom: state.save, saveExerciseMedia: state.save }));
vi.mock('@/core/offline/ids', () => ({ uuidv7: () => '01900000-0000-7000-8000-000000000001' }));
vi.mock('@/lib/compress-image', () => ({ compressImage: async () => new Blob(['image'], { type: 'image/jpeg' }) }));
vi.mock('@/core/supabase/lazy', () => ({ loadSupabaseBrowser: async () => ({
  auth: { getUser: async () => ({ data: { user: { id: 'captain' } }, error: null }) },
  storage: { from: () => ({ upload: state.upload, remove: state.remove,
    getPublicUrl: (path: string) => ({ data: { publicUrl: `https://example.com/${path}` } }),
  }) },
}) }));
const values = { name: 'Bench', nameEn: '', bodyPart: 'chest', target: '', equipment: '', secondaryMuscles: [], instructions: [], video: '' };
const t = (key: string) => key;
beforeEach(() => { vi.clearAllMocks(); state.upload.mockResolvedValue({ error: null }); state.remove.mockResolvedValue({ error: null }); state.save.mockResolvedValue({ data: { id: 'saved' } }); });
it('saves uploaded image paths and playable video URLs with the exercise', async () => {
  await saveExerciseWithMedia(values, new File(['image'], 'photo.png', { type: 'image/png' }), new File(['video'], 'demo.mp4', { type: 'video/mp4' }), t);
  expect(state.upload).toHaveBeenCalledTimes(2);
  expect(state.save).toHaveBeenCalledWith(expect.objectContaining({
    mediaPath: 'exercise-media/captain/01900000-0000-7000-8000-000000000001.jpg',
    video: 'https://example.com/captain/01900000-0000-7000-8000-000000000001.mp4',
  }), undefined);
});
it('preserves uploads after a save reports an error because a database transport failure can follow a commit', async () => {
  state.save.mockResolvedValue({ error: 'saveError' });
  expect(await saveExerciseWithMedia(values, null, new File(['v'], 'demo.webm', { type: 'video/webm' }), t, 'existing')).toEqual({ error: 'saveError' });
  expect(state.remove).not.toHaveBeenCalled();
});
it('rejects unsupported video types before uploading or saving', async () => {
  expect(await saveExerciseWithMedia(values, null, new File(['v'], 'x.mov', { type: 'video/quicktime' }), t)).toEqual({ error: 'mediaFailed' });
  expect(state.upload).not.toHaveBeenCalled();
  expect(state.save).not.toHaveBeenCalled();
});
it('saves media-only changes without requiring an imported name or muscle to match the full editor', async () => {
  expect(await saveExerciseWithMedia({ ...values, name: '', bodyPart: 'source label' }, null, null, t, 'existing', true)).toEqual({ data: { id: 'saved' } });
  expect(state.save).toHaveBeenCalledWith(expect.objectContaining({ bodyPart: 'source label' }), 'existing');
});
it('preserves uploads if a save response is lost because the database may already reference them', async () => {
  state.save.mockRejectedValue(new Error('connection interrupted'));
  await saveExerciseWithMedia(values, null, new File(['v'], 'demo.mp4', { type: 'video/mp4' }), t, 'existing');
  expect(state.remove).not.toHaveBeenCalled();
});
