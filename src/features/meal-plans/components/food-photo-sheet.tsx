'use client';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/core/i18n/client';
import { Button } from '@/ui/button';
import { ResponsiveDialog } from '@/ui/responsive-dialog';
import type { Food } from '../types';
import { foodFormMessages, messages } from '../messages';
import { saveFoodPhoto } from '../data/custom-food-photo';

export function FoodPhotoSheet({ food, openerId, onClose, onSaved }: { food: Food; openerId: string; onClose: () => void; onSaved: (photo: string | null) => void }) {
  const t = useT(messages), ft = useT(foodFormMessages), saving = useRef(false);
  const [file, setFile] = useState<File | null>(null), [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  async function save() {
    if (!file || saving.current) return;
    saving.current = true; setBusy(true); setError('');
    try {
      const result = await saveFoodPhoto(food.id, file, t);
      if (result.ok) onSaved(result.data.photo); else setError(result.error);
    } catch { setError(t('photoFailed')); }
    finally { saving.current = false; setBusy(false); }
  }
  return <ResponsiveDialog modal openerId={openerId} fallbackId={openerId} title={ft('photoAction', { name: food.name })}
    onClose={() => { if (!saving.current) onClose(); }} onDismiss={() => { if (!saving.current) onClose(); }}
    className="sheet fixed inset-0 z-50 m-auto max-h-[90dvh] w-full max-w-lg space-y-stack overflow-y-auto rounded-card p-card text-ink">
    <label className="block text-sm">{t('optionalPhoto')}<input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" className="block min-h-12 w-full min-w-0 p-stack"
      onChange={event => { const next = event.target.files?.[0] ?? null; setFile(next); setPreview(next ? URL.createObjectURL(next) : ''); }} /></label>
    {/* The preview is a local, temporary object URL. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {preview && <img src={preview} alt={t('optionalPhoto')} width={240} height={240} className="mx-auto size-60 rounded-control object-contain" />}
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    <div className="flex gap-inline"><Button disabled={!file || busy} onClick={() => void save()}>{t(busy ? 'saving' : 'saveFood')}</Button>
      <Button variant="secondary" disabled={busy} onClick={onClose}>{ft('cancel')}</Button></div>
  </ResponsiveDialog>;
}
