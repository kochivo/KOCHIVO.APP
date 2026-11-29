import { loadSupabaseBrowser } from '@/core/supabase/lazy';
import { uuidv7 } from '@/core/offline/ids';
import { compressImage } from '@/lib/compress-image';
import type { Translator } from '@/core/i18n/messages';
import type { messages } from '../messages';
import type { ExerciseValues } from '../exercise-preview';
import { saveCustom, saveExerciseMedia } from '../../training/data/editor-actions';

const bucket = 'exercise-media';
export async function saveExerciseWithMedia(values: ExerciseValues, image: File | null, video: File | null,
  t: Translator<typeof messages>, id?: string, mediaOnly = false): ReturnType<typeof saveCustom> {
  const save = (draft: ExerciseValues) => mediaOnly && id ? saveExerciseMedia(draft, id) : saveCustom(draft, id);
  if (!image && !video) return save(values);
  if ((image && (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 10 * 1024 * 1024))
    || (video && (!['video/mp4', 'video/webm'].includes(video.type) || video.size > 25 * 1024 * 1024))) return { error: t('mediaFailed') };
  const client = await loadSupabaseBrowser();
  const auth = await client.auth.getUser();
  if (auth.error || !auth.data.user) return { error: t('saveError') };
  const uploaded: string[] = [];
  let cleanupAllowed = true;
  try {
    const draft = { ...values };
    if (image) {
      const blob = await compressImage(image, 1000, 0.8, t, true);
      if (blob.type !== 'image/jpeg' || blob.size > 1024 * 1024) return { error: t('mediaFailed') };
      const key = `${auth.data.user.id}/${uuidv7()}.jpg`;
      const result = await client.storage.from(bucket).upload(key, blob, { contentType: blob.type, upsert: false });
      if (result.error) return { error: t('mediaFailed') };
      uploaded.push(key); draft.mediaPath = `${bucket}/${key}`;
    }
    if (video) {
      const key = `${auth.data.user.id}/${uuidv7()}.${video.type === 'video/mp4' ? 'mp4' : 'webm'}`;
      const result = await client.storage.from(bucket).upload(key, video, { contentType: video.type, upsert: false });
      if (result.error) return { error: t('mediaFailed') };
      uploaded.push(key); draft.video = client.storage.from(bucket).getPublicUrl(key).data.publicUrl;
    }
    // A lost response does not prove the database write failed; keep its uploads in that case.
    cleanupAllowed = false;
    const result = await save(draft);
    return result;
  } catch { return { error: t('mediaFailed') }; }
  finally {
    // Remove only this attempt's uploads if the exercise row was not saved.
    if (cleanupAllowed && uploaded.length) {
      try { await client.storage.from(bucket).remove(uploaded); } catch { /* Allow a retry even if cleanup is unavailable. */ }
    }
  }
}
