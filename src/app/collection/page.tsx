'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService } from '@/application/appService';
import { MVP_MISSIONS } from '@/content/mvpCatalog';
import type { RewardRecord } from '@/domain/types';

export default function CollectionPage() {
  const [service] = useState(() => new AppApplicationService());
  const [rewards, setRewards] = useState<RewardRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  const loadRewards = useCallback(async () => {
    const snap = await service.repo.readExportSnapshot();
    setRewards(snap?.rewards ?? []);
    setLoaded(true);
  }, [service]);

  useEffect(() => {
    service.pinGate.lock();
    service.repo.readExportSnapshot().then((snap) => {
      setRewards(snap?.rewards ?? []);
      setLoaded(true);
    });
  }, [service]);

  const earnedMap = new Map(rewards.map((r) => [r.rewardId, r]));
  const equippedList = rewards.filter((r) => r.equipped);

  const handleToggleEquip = async (rewardId: string) => {
    await service.toggleRewardEquipped(rewardId);
    await loadRewards();
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#D5E9D4] px-5 py-4">
        <div>
          <h1 className="text-2xl font-bold">Álbum e Casa Decorável</h1>
          <p className="text-sm text-[#3C3433]/80">
            {rewards.length}/20 figurinhas conquistadas · {equippedList.length} na casinha da gatinha
          </p>
        </div>
        <Link
          href="/"
          className="min-h-[48px] inline-flex items-center rounded-xl bg-white px-4 py-2 font-bold focus-visible:outline-3 focus-visible:outline-[#245B91]"
        >
          Voltar
        </Link>
      </header>

      <section
        data-testid="decorated-home-preview"
        className="rounded-2xl bg-[#FFF8EE] p-5 border-2 border-[#895447]/25 flex flex-col gap-2"
      >
        <h2 className="text-lg font-bold">Cantinho da Gatinha</h2>
        {equippedList.length === 0 ? (
          <p className="text-sm text-[#3C3433]/80">
            Toque em qualquer figurinha conquistada abaixo para decorar o cantinho da gatinha (nenhuma moeda necessária).
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {equippedList.map((rw) => (
              <span
                key={rw.rewardId}
                data-testid={`equipped-badge-${rw.rewardId}`}
                className="rounded-full bg-[#EBC56D]/60 px-3.5 py-1.5 text-sm font-bold"
              >
                ★ {rw.rewardId} na casinha
              </span>
            ))}
          </div>
        )}
      </section>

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
                    className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                      earned
                        ? 'bg-[#EBC56D]/30 border-[#895447]/35'
                        : 'bg-[#FFF8EE]/60 border-[#3C3433]/10 opacity-75'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-sm">{earned ? `★ ${m.rewardId}` : m.id}</p>
                      <p className="text-xs mt-1">{earned ? m.rewardLabelPt : m.titleEn}</p>
                    </div>
                    {earned && (
                      <button
                        type="button"
                        data-testid={`btn-equip-${m.rewardId}`}
                        onClick={() => handleToggleEquip(m.rewardId)}
                        className="min-h-[44px] rounded-lg bg-[#895447] px-3 py-1.5 text-xs font-bold text-white focus-visible:outline-3 focus-visible:outline-[#245B91]"
                      >
                        {earned.equipped ? 'Remover da casa' : 'Colocar na casa'}
                      </button>
                    )}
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
