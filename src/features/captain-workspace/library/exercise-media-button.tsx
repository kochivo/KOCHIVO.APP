'use client';
import { useId, useState } from 'react';
import { useT } from '@/core/i18n/client';
import type { LibraryExercise } from '@/features/programs';
import { Button } from '@/ui/button';
import { messages } from './messages';

import dynamic from 'next/dynamic';
const ExerciseMediaSheet = dynamic(() => import('./exercise-media-sheet').then(module => module.ExerciseMediaSheet));

export function ExerciseMediaButton({ exercise, onSaved }: { exercise: LibraryExercise; onSaved: (saved: LibraryExercise) => void }) {
  const t = useT(messages), id = useId(), [open, setOpen] = useState(false);
  return <div className="px-page-x pb-stack"><Button id={id} variant="secondary" block={false} onClick={() => setOpen(true)}>{t('editMedia')}</Button>
    {open && <ExerciseMediaSheet exercise={exercise} openerId={id} onClose={() => setOpen(false)} onSaved={saved => { onSaved(saved); setOpen(false); }} />}
  </div>;
}
