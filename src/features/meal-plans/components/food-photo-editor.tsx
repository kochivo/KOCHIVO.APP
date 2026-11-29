'use client';
import { useId, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { useT } from '@/core/i18n/client';
import { Button } from '@/ui/button';
import type { Food } from '../types';
import { foodFormMessages } from '../messages';

import dynamic from 'next/dynamic';
const FoodPhotoSheet = dynamic(() => import('./food-photo-sheet').then(module => module.FoodPhotoSheet));

export function FoodPhotoEditor({ food, onSaved }: { food: Food; onSaved: (photo: string | null) => void }) {
  const t = useT(foodFormMessages), id = useId(), [open, setOpen] = useState(false);
  if (!food.custom) return null;
  return <>
    <Button id={id} variant="secondary" block={false} onClick={() => setOpen(true)} aria-label={t('photoAction', { name: food.name })}>
      <ImagePlus aria-hidden className="size-4" />{t(food.photo ? 'editPhoto' : 'addPhoto')}
    </Button>
    {open && <FoodPhotoSheet food={food} openerId={id} onClose={() => setOpen(false)} onSaved={photo => { onSaved(photo); setOpen(false); }} />}
  </>;
}
