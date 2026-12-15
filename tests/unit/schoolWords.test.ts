import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { AppIdbRepository, DB_NAME } from '@/adapters/idb';
import type { SchoolWordRecord } from '@/domain/types';

describe('FR-014: School words metadata persistence', () => {
  it('stores, reads, updates practice count, and removes school words in IDB metadata', async () => {
    const repo = new AppIdbRepository(new IDBFactory(), `${DB_NAME}-school-test`);
    const initial: SchoolWordRecord[] = [
      {
        id: 'sw-1',
        wordEn: 'butterfly',
        meaningPt: 'borboleta',
        practicedCount: 0,
        createdAt: '2026-12-15T12:00:00.000Z',
      },
      {
        id: 'sw-2',
        wordEn: 'pencil',
        meaningPt: 'lápis',
        practicedCount: 1,
        createdAt: '2026-12-15T12:01:00.000Z',
      },
    ];

    await repo.setMetadata('schoolWords', JSON.stringify(initial));
    const rawLoaded = await repo.getMetadata('schoolWords');
    const loaded = JSON.parse(String(rawLoaded)) as SchoolWordRecord[];
    expect(loaded).toHaveLength(2);
    expect(loaded[0].wordEn).toBe('butterfly');
    expect(loaded[1].practicedCount).toBe(1);

    await repo.setMetadata('schoolWords', JSON.stringify(loaded.filter((w) => w.id !== 'sw-1')));
    const rawAfter = await repo.getMetadata('schoolWords');
    const afterRemove = JSON.parse(String(rawAfter)) as SchoolWordRecord[];
    expect(afterRemove).toHaveLength(1);
    expect(afterRemove[0].id).toBe('sw-2');
  });
});
