'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService, type AppBootState } from '@/application/appService';
import { PinGatePanel } from '@/components/PinGatePanel';
import type { ParentDashboardMetrics } from '@/domain/learning/dashboard';
import type { SchoolWordRecord } from '@/domain/types';

function formatActiveDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min} min ${sec} s`;
}

export default function ParentsHubPage() {
  const [service] = useState(() => new AppApplicationService());
  const [boot, setBoot] = useState<AppBootState | null>(null);
  const [metrics, setMetrics] = useState<ParentDashboardMetrics | null>(null);
  const [schoolWords, setSchoolWords] = useState<SchoolWordRecord[]>([]);
  const [newWordEn, setNewWordEn] = useState('');
  const [newWordPt, setNewWordPt] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [wifiConfirmed, setWifiConfirmed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [snap, dash, sw] = await Promise.all([
      service.bootstrap(),
      service.getDashboardMetrics(),
      service.getSchoolWords(),
    ]);
    setBoot(snap);
    setMetrics(dash);
    setSchoolWords(sw);
    setUnlocked(service.pinGate.isUnlocked());
  }, [service]);

  useEffect(() => {
    Promise.all([
      service.bootstrap(),
      service.getDashboardMetrics(),
      service.getSchoolWords(),
    ]).then(([snap, dash, sw]) => {
      setBoot(snap);
      setMetrics(dash);
      setSchoolWords(sw);
      setUnlocked(service.pinGate.isUnlocked());
    });
  }, [service]);

  if (!boot) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8">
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
          onProfileReset={reload}
        />
      </main>
    );
  }

  const handleStageUpdate = async (version: 'v1' | 'v2') => {
    if (!wifiConfirmed) return;
    service.pinGate.touchActivity();
    const res = await service.downloadPack(version, {
      activateImmediately: version === 'v1' && !boot.pack.activeVersion,
    });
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
    <main className="mx-auto max-w-5xl px-4 py-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#D7EAF4] px-5 py-4">
        <div>
          <h1 className="text-2xl font-bold">Painel dos Pais</h1>
          <p className="text-sm text-[#3C3433]/80">
            Métricas calculadas localmente de eventos — sem nota automática de fala ou inferência de fluência.
          </p>
        </div>
        <Link
          href="/"
          data-testid="parents-exit-link"
          onClick={() => service.pinGate.lock()}
          className="min-h-[48px] inline-flex items-center rounded-xl bg-white px-4 py-2 font-bold focus-visible:outline-3 focus-visible:outline-[#245B91]"
        >
          Sair (bloquear PIN)
        </Link>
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
          Backup, Restauração e Exclusão
        </Link>
      </nav>

      <section
        data-testid="parent-dashboard"
        className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-4"
      >
        <h2 className="text-xl font-bold">Acompanhamento Pedagógico (MVP)</h2>

        {!metrics || !metrics.hasData ? (
          <div
            data-testid="dashboard-empty-state"
            className="rounded-xl bg-[#FFF8EE] p-4 border border-[#3C3433]/10 text-sm"
          >
            <p className="font-bold">Sem dados de prática registrados ainda.</p>
            <p className="mt-1">
              Quando a criança jogar as primeiras missões, aparecerão aqui as palavras apresentadas, em prática, consolidadas por habilidade e o tempo ativo real.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4" data-testid="dashboard-metrics-grid">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#FFF8EE] p-4 border border-[#3C3433]/10">
                <p className="text-xs font-semibold opacity-75">Palavras apresentadas</p>
                <p data-testid="metric-presented" className="text-2xl font-bold mt-1">
                  {metrics.wordsPresented}/{metrics.totalCatalogWords}
                </p>
                <p className="text-xs mt-1">Ao menos 1 exposição registrada</p>
              </div>
              <div className="rounded-xl bg-[#FFF8EE] p-4 border border-[#3C3433]/10">
                <p className="text-xs font-semibold opacity-75">Consolidadas (Ouvir + Lembrar)</p>
                <p data-testid="metric-consolidated" className="text-2xl font-bold mt-1">
                  {metrics.wordsConsolidatedGlobal}/{metrics.totalCatalogWords}
                </p>
                <p className="text-xs mt-1">Leitura consolidada à parte: {metrics.readingConsolidated}</p>
              </div>
              <div className="rounded-xl bg-[#FFF8EE] p-4 border border-[#3C3433]/10">
                <p className="text-xs font-semibold opacity-75">Revisões pendentes hoje</p>
                <p data-testid="metric-due" className="text-2xl font-bold mt-1">
                  {metrics.dueReviewsCount}
                </p>
                <p className="text-xs mt-1">Missões concluídas: {metrics.completedMissionsCount}/{metrics.totalCatalogMissions}</p>
              </div>
              <div className="rounded-xl bg-[#FFF8EE] p-4 border border-[#3C3433]/10">
                <p className="text-xs font-semibold opacity-75">Tempo ativo acumulado</p>
                <p data-testid="metric-active-time" className="text-2xl font-bold mt-1">
                  {formatActiveDuration(metrics.activeTimeMs)}
                </p>
                <p className="text-xs mt-1">Exclui períodos em background · {metrics.totalAttempts} tentativas</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              {(['listening', 'reading', 'recall'] as const).map((skill) => (
                <div key={skill} className="rounded-xl bg-[#D7EAF4]/40 p-3">
                  <p className="font-bold capitalize">{skill}</p>
                  <p>
                    Apresentadas: {metrics.bySkill[skill].presented} · Prática: {metrics.bySkill[skill].practicing} · Consolidadas:{' '}
                    {metrics.bySkill[skill].consolidated}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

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

      <section className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-bold">Reforço Escolar (Palavras da Escola)</h2>
          <p className="text-sm text-[#3C3433]/80">
            Cadastre palavras em inglês que a criança está aprendendo na escola para aparecerem no modo de prática rápida em Jogar.
          </p>
        </div>

        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            service.pinGate.touchActivity();
            try {
              const next = await service.addSchoolWord(newWordEn, newWordPt);
              setSchoolWords(next);
              setNewWordEn('');
              setNewWordPt('');
              setMessage('Palavra da escola salva localmente.');
            } catch (err) {
              setMessage(err instanceof Error ? err.message : 'Erro ao salvar palavra.');
            }
          }}
        >
          <label className="flex flex-col gap-1 text-xs font-semibold flex-1 min-w-[160px]">
            Palavra em inglês
            <input
              type="text"
              data-testid="school-word-en"
              value={newWordEn}
              onChange={(e) => setNewWordEn(e.target.value)}
              placeholder="ex.: butterfly"
              maxLength={32}
              className="min-h-[44px] rounded-xl border border-[#3C3433]/25 bg-[#FFF8EE] px-3 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold flex-1 min-w-[160px]">
            Significado em português
            <input
              type="text"
              data-testid="school-word-pt"
              value={newWordPt}
              onChange={(e) => setNewWordPt(e.target.value)}
              placeholder="ex.: borboleta"
              maxLength={48}
              className="min-h-[44px] rounded-xl border border-[#3C3433]/25 bg-[#FFF8EE] px-3 text-sm"
            />
          </label>
          <button
            type="submit"
            data-testid="btn-add-school-word"
            className="min-h-[44px] rounded-xl bg-[#895447] px-5 py-2 text-sm font-bold text-white"
          >
            Adicionar palavra
          </button>
        </form>

        {schoolWords.length === 0 ? (
          <p className="text-sm text-[#3C3433]/75">Nenhuma palavra escolar cadastrada ainda.</p>
        ) : (
          <ul data-testid="school-words-list" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {schoolWords.map((sw) => (
              <li
                key={sw.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#FFF8EE] px-3.5 py-2.5 border border-[#895447]/20"
              >
                <div>
                  <p className="font-bold text-sm">{sw.wordEn}</p>
                  <p className="text-xs text-[#3C3433]/80">
                    {sw.meaningPt} · praticada {sw.practicedCount}×
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Ouvir ${sw.wordEn}`}
                    onClick={() => {
                      service.audio.unlockByGesture();
                      void service.audio.speakEnglish(sw.wordEn);
                    }}
                    className="min-h-[44px] min-w-[44px] rounded-lg bg-[#D7EAF4] px-3 text-xs font-bold"
                  >
                    Ouvir
                  </button>
                  <button
                    type="button"
                    data-testid={`btn-remove-school-word-${sw.wordEn}`}
                    onClick={async () => {
                      service.pinGate.touchActivity();
                      const next = await service.removeSchoolWord(sw.id);
                      setSchoolWords(next);
                    }}
                    className="min-h-[44px] rounded-lg bg-white border border-[#3C3433]/20 px-3 text-xs font-semibold"
                  >
                    Remover
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl bg-[#FFF8EE] p-5 border border-[#3C3433]/15 text-sm flex flex-col gap-2">
        <h2 className="text-lg font-bold">Guia de Recuperação e Backup</h2>
        <p>
          1. O Safari/iPadOS não garante retenção permanente em cache se o app ficar muito tempo sem uso. Exporte um backup JSON periodicamente em{' '}
          <Link href="/parents/backup/" className="underline font-semibold">
            Backup e Exclusão
          </Link>
          .
        </p>
        <p>
          2. Caso o conteúdo fique incompleto ou os dados locais sejam limpos pelo sistema, reconecte no Wi-Fi, baixe o pacote novamente e restaure o arquivo JSON validado.
        </p>
      </section>
    </main>
  );
}
