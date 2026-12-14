'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService, type AppBootState } from '@/application/appService';
import { PinGatePanel } from '@/components/PinGatePanel';

export default function ParentsHubPage() {
  const [service, setService] = useState<AppApplicationService | null>(null);
  const [boot, setBoot] = useState<AppBootState | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [wifiConfirmed, setWifiConfirmed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const reload = useCallback(async (svcOverride?: AppApplicationService) => {
    const svc = svcOverride ?? service;
    if (!svc) return;
    setBoot(await svc.bootstrap());
    setUnlocked(svc.pinGate.isUnlocked());
  }, [service]);

  useEffect(() => {
    const svc = new AppApplicationService();
    svc.bootstrap().then((snap) => {
      setService(svc);
      setBoot(snap);
      setUnlocked(svc.pinGate.isUnlocked());
    });
  }, []);

  if (!boot || !service) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p className="font-semibold">Carregando área dos pais...</p>
      </main>
    );
  }

  if (!unlocked) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <PinGatePanel
          service={service}
          settings={boot.settings}
          onUnlocked={() => {
            service.pinGate.touchActivity();
            setUnlocked(true);
          }}
          onProfileReset={() => reload()}
        />
      </main>
    );
  }

  const handleStageUpdate = async (version: 'v1' | 'v2') => {
    if (!wifiConfirmed) return;
    service.pinGate.touchActivity();
    const res = await service.downloadPack(version, { activateImmediately: version === 'v1' && !boot.pack.activeVersion });
    setMessage(
      res.ready
        ? `Pacote ${version} verificado. Ativo: ${res.activeVersion ?? 'nenhum'} · Staging: ${res.stagedVersion ?? 'nenhum'}.`
        : res.reason ?? 'Erro ao baixar pacote'
    );
    await reload();
  };

  const handleActivateBoundary = async () => {
    if (!boot.pack.stagedVersion) return;
    service.pinGate.touchActivity();
    const res = await service.activateStagedUpdate(boot.pack.stagedVersion);
    setMessage(res.ok ? `Pacote ativo atualizado para ${res.activeVersion}.` : res.reason);
    await reload();
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#D7EAF4] px-5 py-4">
        <div>
          <h1 className="text-2xl font-bold">Área dos Pais</h1>
          <p className="text-sm text-[#3C3433]/80">Gerenciamento local de conteúdo, configurações e backup.</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/"
            data-testid="parents-exit-link"
            onClick={() => service.pinGate.lock()}
            className="min-h-[48px] inline-flex items-center rounded-xl bg-white px-4 py-2 font-bold focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            Sair (bloquear PIN)
          </Link>
        </div>
      </header>

      {message && (
        <div role="status" data-testid="parents-status" className="rounded-xl bg-[#D5E9D4] px-4 py-3 font-medium">
          {message}
        </div>
      )}

      <nav className="flex flex-wrap gap-3">
        <Link
          href="/parents/settings/"
          data-testid="link-parents-settings"
          className="min-h-[48px] inline-flex items-center rounded-xl bg-[#895447] px-5 py-3 text-white font-bold"
        >
          Configurações
        </Link>
        <Link
          href="/parents/backup/"
          data-testid="link-parents-backup"
          className="min-h-[48px] inline-flex items-center rounded-xl bg-[#D5E9D4] px-5 py-3 text-[#3C3433] font-bold"
        >
          Backup e Exclusão
        </Link>
      </nav>

      <section className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-3">
        <h2 className="text-xl font-bold">Pacotes Offline e Atualizações</h2>
        <p className="text-sm">
          Ativo: <strong data-testid="parents-active-pack">{boot.pack.activeVersion ?? 'nenhum'}</strong> · Staging:{' '}
          <strong data-testid="parents-staged-pack">{boot.pack.stagedVersion ?? 'nenhum'}</strong>
        </p>

        <label className="flex items-center gap-2 text-sm font-medium min-h-[44px]">
          <input
            type="checkbox"
            data-testid="parents-wifi-checkbox"
            checked={wifiConfirmed}
            onChange={(e) => setWifiConfirmed(e.target.checked)}
            className="h-5 w-5"
          />
          Estou em Wi-Fi (confirmar download com verificação SHA-256).
        </label>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            data-testid="parents-download-v1"
            disabled={!wifiConfirmed}
            onClick={() => handleStageUpdate('v1')}
            className="min-h-[48px] rounded-xl bg-[#895447] px-4 py-2 text-white font-semibold disabled:opacity-50"
          >
            Baixar pacote v1
          </button>
          <button
            type="button"
            data-testid="parents-stage-v2"
            disabled={!wifiConfirmed}
            onClick={() => handleStageUpdate('v2')}
            className="min-h-[48px] rounded-xl bg-[#D7EAF4] px-4 py-2 font-semibold disabled:opacity-50"
          >
            Preparar atualização v2 (staging)
          </button>
          {boot.pack.stagedVersion && (
            <button
              type="button"
              data-testid="parents-activate-staged"
              onClick={handleActivateBoundary}
              className="min-h-[48px] rounded-xl bg-[#D5E9D4] px-4 py-2 font-bold"
            >
              Ativar {boot.pack.stagedVersion} agora
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
