'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService } from '@/application/appService';
import { MVP_MISSIONS } from '@/content/mvpCatalog';
import type { RewardRecord } from '@/domain/types';

export default function CollectionPage() {
  const [rewards, setRewards] = useState<RewardRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const svc = new AppApplicationService();
    svc.pinGate.lock();
    svc.repo.readExportSnapshot().then((snap) => {
      setRewards(snap?.rewards ?? []);
      setLoaded(true);
    });
  }, []);

  const earnedMap = new Map(rewards.map((r) => [r.rewardId, r]));

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 flex flex-col gap-4">
      <header className="flex items-center justify-between rounded-2xl bg-[#D5E9D4] px-5 py-4">
        <div>
          <h1 className="text-2xl font-bold">Álbum de Figurinhas</h1>
          <p className="text-sm text-[#3C3433]/80">
            {rewards.length}/20 figurinhas conquistadas nas aventuras
          </p>
        </div>
        <Link
          href="/"
          className="min-h-[48px] inline-flex items-center rounded-xl bg-white px-4 py-2 font-bold focus-visible:outline-3 focus-visible:outline-[#245B91]"
        >
          Voltar
        </Link>
      </header>

      <section className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15">
        {!loaded ? (
          <p>Carregando álbum...</p>
        ) : (
          <>
            {rewards.length === 0 && (
              <p className="mb-4 text-base">
                Nenhuma figurinha conquistada ainda. Cada missão entrega uma figurinha especial — explore no seu tempo!
              </p>
            )}
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {MVP_MISSIONS.map((m) => {
                const earned = earnedMap.get(m.rewardId);
                return (
                  <li
                    key={m.rewardId}
                    className={`rounded-xl p-4 border ${
                      earned
                        ? 'bg-[#EBC56D]/35 border-[#895447]/35'
                        : 'bg-[#FFF8EE]/60 border-[#3C3433]/10 opacity-75'
                    }`}
                  >
                    <p className="font-bold text-sm">{earned ? `★ ${m.rewardId}` : m.id}</p>
                    <p className="text-xs mt-1">{earned ? m.rewardLabelPt : m.titleEn}</p>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}
