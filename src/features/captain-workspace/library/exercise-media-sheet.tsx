'use client';
import { useRef, useState } from 'react';
import { useT } from '@/core/i18n/client';
import type { LibraryExercise } from '@/features/programs';
import { ExerciseVideoPreview } from '@/features/workout';
import { Button } from '@/ui/button';
import { ResponsiveDialog } from '@/ui/responsive-dialog';
import { ExerciseMediaFields } from './exercise-media-fields';
import { saveExerciseWithMedia } from './data/exercise-media';
import { messages } from './messages';

export function ExerciseMediaSheet({ exercise, openerId, onClose, onSaved }: { exercise: LibraryExercise; openerId: string; onClose: () => void; onSaved: (saved: LibraryExercise) => void }) {
  const t = useT(messages), saving = useRef(false);
  const [image, setImage] = useState<File | null>(null), [video, setVideo] = useState<File | null>(null);
  const [path, setPath] = useState<string | null | undefined>(undefined), [link, setLink] = useState(exercise.video_url ?? '');
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function save() {
    if (saving.current) return;
    saving.current = true; setBusy(true); setError('');
    try {
      const result = await saveExerciseWithMedia({ name: '', nameEn: '', bodyPart: '', target: '', equipment: '',
        secondaryMuscles: [], instructions: [], video: link, mediaPath: path }, image, video, t, exercise.id, true);
      if (result.error !== undefined) setError(result.error); else onSaved(result.data);
    } catch { setError(t('mediaFailed')); }
    finally { saving.current = false; setBusy(false); }
  }
  return <ResponsiveDialog modal openerId={openerId} fallbackId={openerId} title={exercise.name_ar || exercise.name_en}
    onClose={() => { if (!saving.current) onClose(); }} onDismiss={() => { if (!saving.current) onClose(); }}
    className="sheet fixed inset-0 z-50 m-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-card p-card text-ink">
    <form className="space-y-stack" onSubmit={event => { event.preventDefault(); void save(); }}>
      <fieldset disabled={busy} className="space-y-stack">
        <ExerciseMediaFields image={image} video={video} imagePath={path === undefined ? exercise.media_path : path}
          onImage={setImage} onVideo={setVideo} onRemoveImage={() => { setImage(null); setPath(null); }} />
        <label className="block text-sm text-muted">{t('videoLink')}<input type="url" dir="ltr" maxLength={500} value={link} onChange={event => setLink(event.target.value)}
          className="block min-h-12 w-full rounded-control border border-line bg-surface px-stack" /></label>
        <ExerciseVideoPreview url={link} name={exercise.name_ar || exercise.name_en} invalidMessage={t('videoError')} />
      </fieldset>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap gap-inline"><Button type="submit" disabled={busy}>{t(busy ? 'saving' : 'save')}</Button>
        <Button variant="secondary" disabled={busy} onClick={onClose}>{t('cancel')}</Button></div>
    </form>
  </ResponsiveDialog>;
}
