'use client';
import { useEffect, useState } from 'react';
import { useT } from '@/core/i18n/client';
import { exerciseMediaUrl } from '@/core/storage/media-url';
import { ExerciseImage } from '@/ui/exercise-image';
import { Button } from '@/ui/button';
import { messages } from './messages';

export function ExerciseMediaFields({ image, video, imagePath, onImage, onVideo, onRemoveImage }: {
  image: File | null; video: File | null; imagePath?: string | null;
  onImage: (file: File | null) => void; onVideo: (file: File | null) => void; onRemoveImage: () => void;
}) {
  const t = useT(messages);
  const [preview, setPreview] = useState('');
  const [videoPreview, setVideoPreview] = useState('');
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => { if (videoPreview) URL.revokeObjectURL(videoPreview); }, [videoPreview]);
  const source = image ? preview : imagePath ? exerciseMediaUrl(imagePath) : '';
  return <div className="space-y-stack">
    <p className="text-sm text-muted">{t('mediaHint')}</p>
    <label className="block space-y-inline text-sm text-muted">{t('exerciseImage')}
      <input key={image ? 'selected-image' : 'empty-image'} type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
        const file = event.target.files?.[0] ?? null;
        setPreview(file ? URL.createObjectURL(file) : ''); onImage(file);
      }}
        className="block min-h-12 w-full min-w-0 rounded-control border border-line p-stack" />
    </label>
    {source && <ExerciseImage src={source} alt={t('exerciseImage')} width={320} height={220} fullWidth eager />}
    {(image || imagePath) && <Button variant="secondary" onClick={onRemoveImage}>{t('removeImage')}</Button>}
    <label className="block space-y-inline text-sm text-muted">{t('uploadVideo')}
      <input key={video ? 'selected-video' : 'empty-video'} type="file" accept="video/mp4,video/webm" onChange={event => {
        const file = event.target.files?.[0] ?? null;
        setVideoPreview(file ? URL.createObjectURL(file) : ''); onVideo(file);
      }}
        className="block min-h-12 w-full min-w-0 rounded-control border border-line p-stack" />
    </label>
    {video && videoPreview && <video src={videoPreview} controls playsInline preload="metadata" aria-label={t('uploadVideo')} className="aspect-video w-full rounded-control bg-bg-deep" />}
    {video && <div className="flex flex-wrap items-center gap-inline"><span className="min-w-0 break-all text-xs text-muted">{video.name}</span>
      <Button variant="secondary" onClick={() => onVideo(null)}>{t('removeVideoFile')}</Button></div>}
  </div>;
}
