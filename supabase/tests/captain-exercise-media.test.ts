import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { asUser, createTestDb, createUser } from './harness';

let db: PGlite, captain: string, other: string, player: string;
beforeAll(async () => {
  db = await createTestDb();
  captain = await createUser(db, 'captain');
  other = await createUser(db, 'captain');
  player = await createUser(db, 'player');
});
afterAll(async () => { await db.close(); });
const upload = (user: string, name: string) => asUser(db, user, tx => tx.query(
  `insert into storage.objects (bucket_id,name) values ('exercise-media',$1) returning name`, [name],
));
it('allows captains to upload their illustrations and videos only in their own folder', async () => {
  expect((await upload(captain, `${captain}/image.jpg`)).rows).toHaveLength(1);
  expect((await upload(captain, `${captain}/video.mp4`)).rows).toHaveLength(1);
  expect((await asUser(db, other, tx => tx.query(`select name from storage.objects where bucket_id='exercise-media' and name=$1`, [`${captain}/image.jpg`]))).rows).toHaveLength(0);
  await expect(upload(other, `${captain}/foreign.jpg`)).rejects.toThrow(/row-level security/);
  await expect(upload(player, `${player}/image.jpg`)).rejects.toThrow(/row-level security/);
  await expect(upload(captain, `${captain}/../foreign.jpg`)).rejects.toThrow(/row-level security/);
});
it('blocks suspended captains and keeps the file type and size limits explicit', async () => {
  await db.query('update public.profiles set suspended_at=now() where id=$1', [other]);
  await expect(upload(other, `${other}/image.jpg`)).rejects.toThrow(/row-level security/);
  expect((await db.query(`select file_size_limit,allowed_mime_types from storage.buckets where id='exercise-media'`)).rows)
    .toEqual([{ file_size_limit: 26214400, allowed_mime_types: ['image/gif', 'image/webp', 'image/jpeg', 'video/mp4', 'video/webm'] }]);
});
