'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PhaserStage } from '@/components/PhaserStage';
import { DEFAULT_RUN_ID, PocApplicationService } from '@/application/pocService';
import type { AudioMetrics, PackVerificationResult, PocRun, StorageDiagnostics } from '@/domain/pocTypes';

const STEP_PROMPTS = [
  { label: 'Step 1: Give the kitten some water', targetOption: 'water', options: ['water', 'milk', 'juice'] },
  { label: 'Step 2: Find the bowl', targetOption: 'bowl', options: ['bowl', 'cup', 'spoon'] },
  { label: 'Step 3: Put the bowl on the table', targetOption: 'table', options: ['table', 'chair', 'sofa'] },
] as const;

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function subscribeOnline(cb: () => void): () => void {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

function getOnlineSnapshot(): boolean {
  return navigator.onLine;
}

function getServerOnlineSnapshot(): boolean {
  return true;
}

export default function PocHomePage() {
  const serviceRef = useRef<PocApplicationService | null>(null);
  const isOnline = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, getServerOnlineSnapshot);
  const [pack, setPack] = useState<PackVerificationResult>({
    ready: false,
    state: 'missing',
    version: null,
    verifiedAssets: 0,
    totalAssets: 0,
  });
  const [run, setRun] = useState<PocRun | null>(null);
  const [storage, setStorage] = useState<StorageDiagnostics | null>(null);
  const [audio, setAudio] = useState<AudioMetrics>({
    unlocked: false,
    muted: false,
    isPlaying: false,
    playCount: 0,
    replayCount: 0,
    blockedBeforeGesture: 0,
    duplicatePrevented: 0,
  });
  const [swState, setSwState] = useState<'pending' | 'registered' | 'unsupported'>('pending');
  const [reducedMotionOverride, setReducedMotionOverride] = useState<boolean | null>(null);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [fpsEstimate, setFpsEstimate] = useState<number | null>(null);
  const [lastTapLatencyMs, setLastTapLatencyMs] = useState<number | null>(null);
  const [reactionSignal, setReactionSignal] = useState(0);
  const [liveStatus, setLiveStatus] = useState('Pronto para validar POC-01 a POC-04.');
  const [migrationNote, setMigrationNote] = useState<string>('Não executada');

  const reducedMotion = reducedMotionOverride ?? systemReducedMotion;

  const refreshDiagnostics = useCallback(async () => {
    const svc = serviceRef.current;
    if (!svc) return;
    const [packRes, diagRes] = await Promise.all([
      svc.verifyPackIntegrity(),
      svc.idb.getDiagnostics(DEFAULT_RUN_ID),
    ]);
    setPack(packRes);
    setStorage(diagRes);
    if (diagRes.activeRun) setRun(diagRes.activeRun);
    setAudio(svc.audio.getMetrics());
  }, []);

  useEffect(() => {
    const svc = new PocApplicationService();
    serviceRef.current = svc;

    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const handleMediaChange = () => setSystemReducedMotion(Boolean(mediaQuery?.matches));
    mediaQuery?.addEventListener?.('change', handleMediaChange);

    const handleVisibility = () => {
      if (document.hidden) {
        svc.audio.stopAll();
        setAudio(svc.audio.getMetrics());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    svc.bootstrap().then((snap) => {
      setSystemReducedMotion(Boolean(mediaQuery?.matches));
      setPack(snap.pack);
      setRun(snap.run);
      setStorage(snap.storage);
      setAudio(snap.audio);
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then(() => setSwState('registered'))
        .catch(() => setSwState('unsupported'));
    } else {
      queueMicrotask(() => setSwState('unsupported'));
    }

    return () => {
      mediaQuery?.removeEventListener?.('change', handleMediaChange);
      document.removeEventListener('visibilitychange', handleVisibility);
      svc.audio.stopAll();
    };
  }, []);

  const handleUnlockAndPlay = async (isReplay = false) => {
    const svc = serviceRef.current;
    if (!svc) return;
    const t0 = nowMs();
    await svc.audio.unlockByGesture();
    const res = await svc.audio.play('/packs/poc-v1/audio/voice-water.mp3', { isReplay });
    setAudio(svc.audio.getMetrics());
    setLastTapLatencyMs(Number((nowMs() - t0).toFixed(2)));
    setLiveStatus(
      res === 'muted'
        ? 'Áudio desbloqueado (modo mudo ativo; legenda visível).'
        : `Áudio ${isReplay ? 'repetido' : 'tocado'} por gesto (${res}).`
    );
  };

  const handleToggleMute = () => {
    const svc = serviceRef.current;
    if (!svc) return;
    const next = !audio.muted;
    svc.audio.setMuted(next);
    setAudio(svc.audio.getMetrics());
    setLiveStatus(next ? 'Som silenciado; legenda mantida.' : 'Som ativado.');
  };

  const handleDownloadPack = async (simulateCorrupt = false) => {
    const svc = serviceRef.current;
    if (!svc) return;
    setLiveStatus(simulateCorrupt ? 'Testando detecção de hash corrompido...' : 'Baixando e verificando SHA-256...');
    const result = await svc.downloadPack(simulateCorrupt);
    setPack(result);
    await refreshDiagnostics();
    setLiveStatus(
      simulateCorrupt
        ? `Proteção de hash ativa: ${result.reason ?? 'rejeitado'}`
        : result.ready
          ? `Pacote ${result.version} verificado (${result.verifiedAssets}/${result.totalAssets} assets).`
          : `Falha no pacote: ${result.reason ?? 'erro'}`
    );
  };

  const handleStepChoice = async (optionId: string) => {
    const svc = serviceRef.current;
    if (!svc || !run) return;
    const t0 = nowMs();
    const stepCfg = STEP_PROMPTS[Math.min(run.stepIndex, STEP_PROMPTS.length - 1)];
    const isCorrect = optionId === stepCfg.targetOption;
    const outcome = await svc.submitStepChoice(optionId, isCorrect);
    setLastTapLatencyMs(Number((nowMs() - t0).toFixed(2)));

    if (outcome.status === 'committed') {
      setRun(outcome.run);
      setReactionSignal((s) => s + 1);
      if (svc.audio.getMetrics().unlocked) {
        await svc.audio.play(isCorrect ? '/packs/poc-v1/audio/sfx-happy.mp3' : '/packs/poc-v1/audio/sfx-hint.mp3');
      }
      setLiveStatus(
        isCorrect
          ? `Etapa confirmada em IDB! Passo atual: ${outcome.run.stepIndex}/${outcome.run.totalSteps}.`
          : `Pista gentil: tente "${stepCfg.targetOption}".`
      );
    } else if (outcome.status === 'idempotent') {
      setLiveStatus('Retry idempotente preservado sem duplicação.');
    } else {
      setLiveStatus(`Bloqueio de conflito/duplo toque: ${outcome.reason}`);
    }
    await refreshDiagnostics();
  };

  const handleMigrationTest = async () => {
    const svc = serviceRef.current;
    if (!svc) return;
    const audit = await svc.idb.migrateV1ToV2Additive();
    await refreshDiagnostics();
    setMigrationNote(`v${audit.version} OK (${audit.preservedRuns} runs, ${audit.preservedAttempts} attempts)`);
    setLiveStatus(`Migração v1→v2 concluída sem perda (${audit.preservedAttempts} tentativas preservadas).`);
  };

  const handleAbortTest = async () => {
    const svc = serviceRef.current;
    if (!svc) return;
    const aborted = await svc.idb.simulateAbortedCommit(DEFAULT_RUN_ID, 'abort-test', 999);
    await refreshDiagnostics();
    setLiveStatus(aborted ? 'Transação abortada preservou estado anterior.' : 'Abort não disparado.');
  };

  const handleResetPoc = async () => {
    const svc = serviceRef.current;
    if (!svc) return;
    await svc.idb.resetPocData();
    const snap = await svc.bootstrap();
    setPack(snap.pack);
    setRun(snap.run);
    setStorage(snap.storage);
    setLiveStatus('Dados da POC reiniciados.');
  };

  const handleHotspotTap = useCallback((target: 'kitten' | 'water-bowl', latencyMs: number) => {
    setLastTapLatencyMs(latencyMs);
    setLiveStatus(`Toque no canvas (${target}) registrado em ${latencyMs} ms.`);
  }, []);

  const currentStep = STEP_PROMPTS[Math.min(run?.stepIndex ?? 0, STEP_PROMPTS.length - 1)];

  return (
    <main className="mx-auto max-w-6xl px-4 py-4 flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#D7EAF4] px-4 py-3 border border-[#3C3433]/10">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#3C3433]">
            Little English Adventure — POC W01
          </h1>
          <p className="text-sm text-[#3C3433]/80">
            Mascote provisório original · Assets sintéticos · Sem PII/nuvem
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm font-semibold">
          <span
            data-testid="network-badge"
            className={`rounded-full px-3 py-1.5 ${isOnline ? 'bg-[#D5E9D4]' : 'bg-[#F6D6C8]'}`}
          >
            {isOnline ? 'Online' : 'Offline'}
          </span>
          <span
            data-testid="pack-badge"
            className={`rounded-full px-3 py-1.5 ${pack.ready ? 'bg-[#D5E9D4]' : 'bg-[#EBC56D]'}`}
          >
            {pack.ready ? `Pack Ready (${pack.version})` : `Pack ${pack.state}`}
          </span>
          <span data-testid="sw-badge" className="rounded-full bg-[#FFF8EE] px-3 py-1.5">
            SW: {swState}
          </span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-7 flex flex-col gap-3">
          <PhaserStage
            reducedMotion={reducedMotion}
            reactionSignal={reactionSignal}
            onSceneReady={setFpsEstimate}
            onHotspotTap={handleHotspotTap}
          />

          <div
            aria-live="polite"
            data-testid="live-status"
            className="rounded-xl bg-[#F6D6C8]/60 px-4 py-3 text-base font-medium text-[#3C3433]"
          >
            {liveStatus}
          </div>

          <div className="rounded-2xl bg-white/80 p-4 border border-[#3C3433]/10 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-bold" data-testid="step-prompt">
                {run?.status === 'completed' ? 'Mission complete! Great job!' : currentStep.label}
              </p>
              <span className="text-sm font-semibold" data-testid="run-progress">
                Passo {run?.stepIndex ?? 0}/{run?.totalSteps ?? 3} · Status: {run?.status ?? 'active'}
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              {currentStep.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  data-testid={`option-${opt}`}
                  disabled={run?.status === 'completed'}
                  onClick={() => handleStepChoice(opt)}
                  className="min-h-[48px] min-w-[96px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold text-base disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-[#245B91]"
                >
                  {opt}
                </button>
              ))}
              <button
                type="button"
                data-testid="dom-hotspot-fallback"
                onClick={() => {
                  setReactionSignal((s) => s + 1);
                  setLiveStatus('Alternativa DOM para hotspot executada.');
                }}
                className="min-h-[48px] min-w-[48px] rounded-xl bg-[#D5E9D4] px-4 py-3 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                Acariciar gatinha (DOM)
              </button>
            </div>
          </div>
        </section>

        <aside className="lg:col-span-5 rounded-2xl bg-white/85 p-4 border border-[#3C3433]/10 flex flex-col gap-3">
          <h2 className="text-lg font-bold">Painel de Validação POC-01 a POC-04</h2>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="btn-unlock-audio"
              onClick={() => handleUnlockAndPlay(false)}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#895447] px-4 py-2.5 text-white font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              POC-01: Desbloquear & Ouvir
            </button>
            <button
              type="button"
              data-testid="btn-replay-audio"
              onClick={() => handleUnlockAndPlay(true)}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#D7EAF4] px-4 py-2.5 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              Replay
            </button>
            <button
              type="button"
              data-testid="btn-mute-audio"
              onClick={handleToggleMute}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#F6D6C8] px-4 py-2.5 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              {audio.muted ? 'Ativar som' : 'Silenciar'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="btn-download-pack"
              onClick={() => handleDownloadPack(false)}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#895447] px-4 py-2.5 text-white font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              POC-02: Baixar & Verificar Pack
            </button>
            <button
              type="button"
              data-testid="btn-corrupt-pack"
              onClick={() => handleDownloadPack(true)}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#EBC56D] px-4 py-2.5 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              Simular Hash Inválido
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="btn-migrate-v2"
              onClick={handleMigrationTest}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#D5E9D4] px-4 py-2.5 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              POC-03: Migrar IDB v1→v2
            </button>
            <button
              type="button"
              data-testid="btn-abort-tx"
              onClick={handleAbortTest}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#F6D6C8] px-4 py-2.5 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              Testar Abort IDB
            </button>
            <button
              type="button"
              data-testid="btn-reduced-motion"
              onClick={() => setReducedMotionOverride((v) => !(v ?? systemReducedMotion))}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#D7EAF4] px-4 py-2.5 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              {reducedMotion ? 'Movimento: Reduzido' : 'Movimento: Normal'}
            </button>
            <button
              type="button"
              data-testid="btn-reset-poc"
              onClick={handleResetPoc}
              className="min-h-[48px] min-w-[48px] rounded-xl border border-[#895447] px-4 py-2.5 text-[#895447] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              Reset POC
            </button>
          </div>

          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm border-t border-[#3C3433]/10 pt-3">
            <dt className="font-semibold">Áudio desbloqueado:</dt>
            <dd data-testid="diag-audio-unlocked">{audio.unlocked ? 'sim' : 'não'}</dd>
            <dt className="font-semibold">Reproduções / Replays:</dt>
            <dd data-testid="diag-audio-counts">
              {audio.playCount} / {audio.replayCount}
            </dd>
            <dt className="font-semibold">Pack verificado:</dt>
            <dd data-testid="diag-pack-assets">
              {pack.verifiedAssets}/{pack.totalAssets}
            </dd>
            <dt className="font-semibold">IDB Schema:</dt>
            <dd data-testid="diag-idb-schema">v{storage?.schemaVersion ?? 1}</dd>
            <dt className="font-semibold">Tentativas salvas:</dt>
            <dd data-testid="diag-attempts">{storage?.attemptCount ?? 0}</dd>
            <dt className="font-semibold">Persistent Storage:</dt>
            <dd data-testid="diag-persistent">{String(storage?.persistentGranted ?? 'n/a')}</dd>
            <dt className="font-semibold">Migração v1→v2:</dt>
            <dd data-testid="diag-migration">{migrationNote}</dd>
            <dt className="font-semibold">Latência toque / FPS:</dt>
            <dd data-testid="diag-perf">
              {lastTapLatencyMs !== null ? `${lastTapLatencyMs} ms` : '—'} / {fpsEstimate ?? '—'} fps
            </dd>
          </dl>
        </aside>
      </div>
    </main>
  );
}
