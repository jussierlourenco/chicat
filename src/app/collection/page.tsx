'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService } from '@/application/appService';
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

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 flex flex-col gap-4">
      <header className="flex items-center justify-between rounded-2xl bg-[#D5E9D4] px-5 py-4">
        <h1 className="text-2xl font-bold">Álbum e Coleção</h1>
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
        ) : rewards.length === 0 ? (
          <p className="text-base">
            Nenhuma figurinha conquistada ainda. Quando começar as aventuras, cada missão entrega uma figurinha especial — sem pressa!
          </p>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rewards.map((rw) => (
              <li key={rw.rewardId} className="rounded-xl bg-[#FFF8EE] p-4 border border-[#895447]/20">
                <p className="font-bold">{rw.rewardId}</p>
                <p className="text-sm text-[#3C3433]/75">Missão: {rw.sourceMissionId}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
