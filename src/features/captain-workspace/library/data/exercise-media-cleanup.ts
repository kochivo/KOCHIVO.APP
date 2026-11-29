import type { supabaseServer } from '@/core/supabase/server';

type Media = { media_path: string | null; video_url: string | null };
export async function cleanupExerciseMedia(client: Awaited<ReturnType<typeof supabaseServer>>, owner: string, previous: Media | null, saved: Media) {
  if (!previous) return;
  for (const column of ['media_path', 'video_url'] as const) {
    const value = previous[column];
    if (!value || value === saved[column]) continue;
    const prefix = 'exercise-media/';
    let key = value.startsWith(prefix) ? value.slice(prefix.length) : '';
    if (column === 'video_url') {
      try { key = new URL(value).pathname.split('/storage/v1/object/public/exercise-media/')[1] ?? ''; } catch { continue; }
      if (client.storage.from('exercise-media').getPublicUrl(key).data.publicUrl !== value) continue;
    }
    if (!key.startsWith(`${owner}/`) || !/^[a-f0-9-]{36}\.(jpg|webp|gif|mp4|webm)$/.test(key.slice(owner.length + 1))) continue;
    try {
      // Other exercises can intentionally share an upload; keep it while any row references it.
      const references = await client.from('exercises').select('id').eq(column, value).limit(1);
      if (references.error || references.data.length) continue;
      const removed = await client.storage.from('exercise-media').remove([key]);
      if (removed.error) console.warn('Exercise media cleanup failed');
    } catch { console.warn('Exercise media cleanup failed'); }
  }
}
