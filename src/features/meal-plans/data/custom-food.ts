'use server';

import { ok, fail } from '@/lib/action-result';
import type { ActionResult } from '@/lib/action-result';
import { getT } from '@/core/i18n/server';
import { uuidv7 } from '@/core/offline/ids';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { messages } from '../messages';
import { customFoodSchema } from '../types';
import type { CustomFoodInput, Food } from '../types';
import { planClient, toFood } from './client';
import type { TablesInsert, TablesUpdate } from '@/types/database';
import { missingReplacesColumn } from './food-replacements';

async function writeCustomFood(input: CustomFoodInput, id?: string): Promise<ActionResult<Food>> {
  const t = await getT(messages);
  const parsed = customFoodSchema.safeParse(input);
  if (!parsed.success) return fail(t('invalidCustomFood'));
  const value = parsed.data;
  const client = await planClient();
  const user = await client.auth.getUser();
  if (user.error || !user.data.user) return fail(t('signInFirst'));
  const owner = user.data.user.id;
  if (value.photoPath && !new RegExp(`^captain-food-photos/${owner}/[0-9a-f-]+\\.jpg$`).test(value.photoPath)) {
    return fail(t('invalidCustomFood'));
  }
  const profile = await client.from('profiles').select('role').eq('id', owner).single();
  if (profile.error || profile.data?.role !== 'captain') return fail(t('couldntSaveTryAgain'));
  const per100 = (number: number) => Math.round(number / value.servingGrams * 1000) / 10;
  const previous = id ? await client.from('foods').select('photo_path').eq('id', id).eq('owner_id', owner).single() : null;
  if (previous?.error) return fail(t('couldntSaveTryAgain'));
  const original = !id && value.copyFrom ? await client.from('foods').select('photo_path')
    .eq('id', value.copyFrom).is('owner_id', null).single() : null;
  if (original?.error) return fail(t('couldntSaveTryAgain'));
  let replacesId = !id ? value.copyFrom : undefined;
  if (replacesId) {
    const existing = await client.from('foods').select('id').eq('owner_id', owner)
      .filter('replaces_id', 'eq', replacesId).is('archived_at', null).maybeSingle();
    if (missingReplacesColumn(existing.error)) replacesId = undefined;
    else if (existing.error) return fail(t('couldntSaveTryAgain'));
    else if (existing.data) id = existing.data.id;
  }
  const values = {
    owner_id: owner, source: 'captain', source_kind: null, source_ref: null, name_ar: value.name,
    ...(value.nameEn !== undefined ? { name_en: value.nameEn || null } : id ? {} : { name_en: null }),
    ...(value.units !== undefined ? { units: value.units } : {}),
    kcal_per_100g: per100(value.kcal), protein_per_100g: per100(value.protein),
    carbs_per_100g: per100(value.carbs), fat_per_100g: per100(value.fat),
    ...(value.fiber !== undefined ? { fiber_per_100g: value.fiber == null ? null : per100(value.fiber) } : {}),
    photo_path: value.photoPath ?? previous?.data?.photo_path ?? original?.data?.photo_path ?? null,
    ...(replacesId ? { replaces_id: replacesId } : {}),
  };
  // Migration 0092 adds units; the generated database types still predate that column.
  const update: TablesUpdate<'foods'> = values;
  const insert: TablesInsert<'foods'> = { ...values, id: uuidv7() };
  const request = id ? client.from('foods').update(update).eq('id', id).eq('owner_id', owner)
    : client.from('foods').insert(insert);
  let { data, error } = await request.select('*').single();
  // Two tabs can submit the first edit together. Reuse the winner rather than creating a copy.
  if (error?.code === '23505' && replacesId && !id) {
    const existing = await client.from('foods').select('id').eq('owner_id', owner)
      .filter('replaces_id', 'eq', replacesId).is('archived_at', null).single();
    if (existing.data && !existing.error) {
      ({ data, error } = await client.from('foods').update(update).eq('id', existing.data.id)
        .eq('owner_id', owner).select('*').single());
    }
  }
  if (missingReplacesColumn(error) && replacesId && !id) {
    const { replaces_id: omitted, ...legacy } = { ...insert, replaces_id: replacesId };
    void omitted;
    ({ data, error } = await client.from('foods').insert(legacy).select('*').single());
  }
  if (error || !data) return fail(t('couldntSaveTryAgain'));
  if (previous?.data?.photo_path && previous.data.photo_path !== data.photo_path) {
    await removePhoto(client, previous.data.photo_path);
  }
  return ok(toFood(data));
}

async function removePhoto(client: Awaited<ReturnType<typeof planClient>>, path: string) {
  const prefix = 'captain-food-photos/';
  if (!path.startsWith(prefix)) return;
  try {
    const { error } = await client.storage.from('captain-food-photos').remove([path.slice(prefix.length)]);
    // The database write has succeeded; a cleanup failure must not roll it back in the UI.
    if (error) console.warn('Custom food photo cleanup failed', error.message);
  } catch (error) {
    unstable_rethrow(error);
    console.warn('Custom food photo cleanup failed');
  }
}

export async function createCustomFood(input: CustomFoodInput): Promise<ActionResult<Food>> {
  return writeCustomFood(input);
}
export async function updateCustomFoodPhoto(id: string, photoPath: string): Promise<ActionResult<Food>> {
  const t = await getT(messages), client = await planClient();
  const auth = await client.auth.getUser(), owner = auth.data.user?.id;
  if (auth.error || !owner || !z.uuid().safeParse(id).success
    || !new RegExp(`^captain-food-photos/${owner}/[0-9a-f-]+\\.jpg$`).test(photoPath)) return fail(t('invalidCustomFood'));
  const previous = await client.from('foods').select('photo_path').eq('id', id).eq('owner_id', owner).single();
  if (previous.error) return fail(t('couldntSaveTryAgain'));
  const result = await client.from('foods').update({ photo_path: photoPath }).eq('id', id).eq('owner_id', owner).select('*').single();
  if (result.error) return fail(t('couldntSaveTryAgain'));
  if (previous.data.photo_path && previous.data.photo_path !== photoPath) await removePhoto(client, previous.data.photo_path);
  return ok(toFood(result.data));
}

export async function updateCustomFood(id: string, input: CustomFoodInput): Promise<ActionResult<Food>> {
  if (!z.uuid().safeParse(id).success) return fail((await getT(messages))('invalidCustomFood'));
  return writeCustomFood(input, id);
}

export async function deleteCustomFood(id: string, blockUsed = false): Promise<ActionResult<{ archived: true } | void>> {
  const t = await getT(messages);
  if (!z.uuid().safeParse(id).success) return fail(t('foodDeleteFailed'));
  const client = await planClient();
  const user = await client.auth.getUser();
  if (user.error || !user.data.user) return fail(t('signInFirst'));
  const { data, error } = await client.from('foods').delete().eq('id', id)
    .eq('owner_id', user.data.user.id).select('photo_path').single();
  if (error?.code === '23503') {
    if (blockUsed) return fail(t('foodDeleteFailed'));
    const archived = await client.from('foods').update({ archived_at: new Date().toISOString() })
      .eq('id', id).eq('owner_id', user.data.user.id).select('id').single();
    if (archived.error || !archived.data) return fail(t('foodDeleteFailed'));
    return ok({ archived: true });
  }
  if (error || !data) return fail(t('foodDeleteFailed'));
  if (data.photo_path) await removePhoto(client, data.photo_path);
  return ok(undefined);
}
