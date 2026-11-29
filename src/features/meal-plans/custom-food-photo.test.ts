import { beforeEach, expect, it, vi } from 'vitest';
import { saveCustomFood, saveFoodPhoto } from './data/custom-food-photo';
import { createT } from '@/core/i18n/messages';
import { messages } from './messages';
const mocks = vi.hoisted(() => ({ upload: vi.fn(), remove: vi.fn(), create: vi.fn(), update: vi.fn(), compress: vi.fn() }));
vi.mock('./data/custom-food', () => ({ createCustomFood: mocks.create, updateCustomFood: mocks.update, updateCustomFoodPhoto: mocks.update }));
vi.mock('@/lib/compress-image', () => ({ compressImage: mocks.compress }));
vi.mock('@/core/supabase/lazy', () => ({ loadSupabaseBrowser: async () => ({
  auth: { getUser: async () => ({ data: { user: { id: 'captain' } }, error: null }) },
  storage: { from: () => ({ upload: mocks.upload, remove: mocks.remove }) },
}) }));
const input = { name: 'Soup', servingGrams: 100, kcal: 100, protein: 5, carbs: 10, fat: 2 };
const t = createT(messages, 'en');
const file = new File(['photo'], 'photo.png', { type: 'image/png' });
beforeEach(() => {
  vi.clearAllMocks();
  mocks.compress.mockResolvedValue(new Blob(['jpeg'], { type: 'image/jpeg' }));
  mocks.upload.mockResolvedValue({ error: null });
  mocks.remove.mockResolvedValue({ error: null });
});
it('removes the uploaded object when the food insert fails', async () => {
  mocks.create.mockRejectedValue(new Error('insert failed'));
  await expect(saveCustomFood(input, file, t)).resolves.toMatchObject({ ok: false, error: expect.any(String) });
  const path = mocks.upload.mock.calls[0]?.[0];
  expect(path).toMatch(/^captain\/[\da-f-]+\.jpg$/);
  expect(mocks.remove).toHaveBeenCalledWith([path]);
});
it('removes the uploaded object and preserves a returned action error', async () => {
  mocks.create.mockResolvedValue({ ok: false, error: t('invalidCustomFood') });
  await expect(saveCustomFood(input, file, t)).resolves.toEqual({ ok: false, error: t('invalidCustomFood') });
  expect(mocks.remove).toHaveBeenCalledWith([mocks.upload.mock.calls[0]?.[0]]);
});
it('saves without a photo and does not upload', async () => {
  mocks.create.mockResolvedValue({ ok: true, data: { id: 'food' } });
  await expect(saveCustomFood(input, null, t)).resolves.toEqual({ ok: true, data: { id: 'food' } });
  expect(mocks.upload).not.toHaveBeenCalled();
});
it('does not insert after an upload error', async () => {
  mocks.upload.mockResolvedValue({ error: { message: 'failed' } });
  await expect(saveCustomFood(input, file, t)).resolves.toMatchObject({ ok: false, error: expect.any(String) });
  expect(mocks.create).not.toHaveBeenCalled();
});
it('stores the bucket-prefixed path and retains the successful upload', async () => {
  mocks.create.mockResolvedValue({ ok: true, data: { id: 'food' } });
  await saveCustomFood(input, file, t);
  const key = mocks.upload.mock.calls[0]?.[0];
  expect(mocks.create).toHaveBeenCalledWith({ ...input, photoPath: `captain-food-photos/${key}` });
  expect(mocks.remove).not.toHaveBeenCalled();
  expect(mocks.compress).toHaveBeenCalledWith(file, 800, 0.8, t, true);
});
it('reports cleanup failure so the form can keep its values for retry', async () => {
  mocks.create.mockRejectedValue(new Error('insert failed'));
  mocks.remove.mockResolvedValue({ error: { message: 'delete failed' } });
  await expect(saveCustomFood(input, file, t)).resolves.toEqual({ ok: false, error: t('photoCleanupFailed') });
});
it('cleans a replacement upload when an edit fails', async () => {
  mocks.update.mockRejectedValue(new Error('update failed'));
  await expect(saveCustomFood(input, file, t, 'food')).resolves.toEqual({ ok: false, error: t('couldntSaveTryAgain') });
  expect(mocks.remove).toHaveBeenCalledWith([mocks.upload.mock.calls[0]?.[0]]);
});
it('saves a photo without submitting nutrition, names or units', async () => {
  mocks.update.mockResolvedValue({ ok: true, data: { id: 'food' } });
  await saveFoodPhoto('food', file, t);
  expect(mocks.update).toHaveBeenCalledWith('food', `captain-food-photos/${mocks.upload.mock.calls[0]?.[0]}`);
  expect(mocks.remove).not.toHaveBeenCalled();
});
it('keeps a photo if the photo-only save response is interrupted', async () => {
  mocks.update.mockRejectedValue(new Error('interrupted response'));
  await expect(saveFoodPhoto('food', file, t)).rejects.toThrow('interrupted response');
  expect(mocks.remove).not.toHaveBeenCalled();
});
