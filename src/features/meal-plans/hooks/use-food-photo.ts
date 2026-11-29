'use client';
import { useCallback } from 'react';
import { useResource } from '@/core/resource';
import type { Food } from '../types';

export function useFoodPhoto(food: Pick<Food, 'id' | 'photo'>) {
  const load = useCallback(async () => food.photo, [food.photo]);
  const photo = useResource(`food-photo:${food.id}`, load, { staleMs: Infinity });
  return {
    photo: photo.data === undefined ? food.photo : photo.data,
    setPhoto: (value: string | null) => { void photo.mutate(() => value, async () => {}); },
  };
}
