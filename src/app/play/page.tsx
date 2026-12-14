'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService, type AppBootState } from '@/application/appService';

const SHELL_STEPS = [
  { label: 'Etapa 1/3 (Shell): Selecionar água', correct: 'water', options: ['water', 'milk', 'juice'] },
  { label: 'Etapa 2/3 (Shell): Encontrar tigela', correct: 'bowl', options: ['bowl', 'cup', 'spoon'] },
  { label: 'Etapa 3/3 (Shell): Colocar na mesa', correct: 'table', options: ['table', 'chair', 'sofa'] },
] as const;

export default function PlayShellPage() {
  const serviceRef = useRef<AppApplicationService | null>(null);
  const visibleSinceRef = useRef<number | null>(null);
  const [boot, setBoot] = useState<AppBootState | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('Shell W02: pronto para checkpoint local.');

  const reloadBoot = useCallback(async () => {
    const svc = serviceRef.current;
    if (!svc) return;
    setBoot(await svc.bootstrap());
  }, []);

  useEffect(() => {
    const svc = new AppApplicationService();
    serviceRef.current = svc;
    svc.pinGate.lock();

    svc.bootstrap().then((state) => {
      setBoot(state);
      if (state.activeSession && !document.hidden) {
        visibleSinceRef.current = performance.now();
      }
    });

    const handleVisibility = async () => {
      const current = serviceRef.current;
      if (!current) return;
      const snap = await current.bootstrap();
      if (document.hidden) {
        if (visibleSinceRef.current !== null && snap.activeSession) {
          const delta = Math.max(0, performance.now() - visibleSinceRef.current);
          visibleSinceRef.current = null;
          await current.recordActiveElapsed(snap.activeSession.id, delta, 'paused');
        }
        if (snap.activeRun && snap.activeRun.status === 'active') {
          await current.pauseRun(snap.activeRun.id);
        }
        setStatusMsg('App em background: tempo ativo pausado (BR-007).');
      } else {
        visibleSinceRef.current = performance.now();
        await reloadBoot();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [reloadBoot]);

  if (!boot) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p className="font-semibold">Carregando sessão...</p>
      </main>
    );
  }

  if (!boot.profile) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 flex flex-col gap-4">
        <p className="text-lg font-bold">Configure um perfil na tela inicial antes de jogar.</p>
        <Link
          href="/"
          className="min-h-[48px] inline-flex items-center rounded-xl bg-[#895447] px-5 py-3 text-white font-semibold w-fit"
        >
          Voltar para Início
        </Link>
      </main>
    );
  }

  const run = boot.activeRun;
  const currentStep = SHELL_STEPS[Math.min(run?.stepIndex ?? 0, SHELL_STEPS.length - 1)];

  const handleStart = async () => {
    const svc = serviceRef.current;
    if (!svc) return;
    await svc.startSampleShellRun('M09');
    await reloadBoot();
    setStatusMsg('Run iniciada no pacote ativo.');
  };

  const handleOption = async (opt: string) => {
    const svc = serviceRef.current;
    if (!svc || !run) return;
    const res = await svc.commitSampleShellStep(opt, opt === currentStep.correct);
    if (res.status === 'committed') {
      if (res.run.status === 'completed') {
        setStatusMsg(
          `Missão concluída! Recompensa única registrada: ${res.reward?.rewardId ?? 'já obtida'}.`
        );
      } else {
        setStatusMsg(`Checkpoint salvo no passo ${res.run.stepIndex}/3.`);
      }
    } else if (res.status === 'conflict') {
      setStatusMsg(res.reason);
    }
    await reloadBoot();
  };

  const handlePauseToggle = async () => {
    const svc = serviceRef.current;
    if (!svc || !run) return;
    if (run.status === 'active') {
      await svc.pauseRun(run.id);
      setStatusMsg('Missão pausada — checkpoint preservado.');
    } else if (run.status === 'paused') {
      await svc.resumeRun(run.id);
      setStatusMsg('Missão retomada no ponto salvo.');
    }
    await reloadBoot();
  };

  const handleActivateBoundaryUpdate = async () => {
    const svc = serviceRef.current;
    if (!svc || !boot.pack.stagedVersion) return;
    const res = await svc.activateStagedUpdate(boot.pack.stagedVersion);
    setStatusMsg(
      res.ok
        ? `Pacote atualizado com segurança para ${res.activeVersion} na fronteira da missão.`
        : res.reason
    );
    await reloadBoot();
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#D7EAF4] px-4 py-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            data-testid="play-home-link"
            className="min-h-[48px] inline-flex items-center rounded-xl bg-white px-4 py-2 font-bold focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            Home
          </Link>
          <h1 className="text-xl font-bold">Área de Jogo (Shell W02)</h1>
        </div>
        <span data-testid="play-active-pack" className="rounded-full bg-[#FFF8EE] px-3 py-1.5 text-sm font-semibold">
          Pack ativo: {boot.pack.activeVersion ?? 'nenhum'}
        </span>
      </header>

      <div role="status" data-testid="play-status" className="rounded-xl bg-[#F6D6C8]/65 px-4 py-3 font-medium">
        {statusMsg}
      </div>

      {boot.pack.stagedVersion && (
        <div
          data-testid="staged-update-banner"
          className="rounded-xl bg-[#EBC56D]/45 p-4 border border-[#895447]/30 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm font-semibold">
            Atualização {boot.pack.stagedVersion} pronta em staging (não interrompe missão em andamento).
          </p>
          <button
            type="button"
            data-testid="btn-activate-staged"
            onClick={handleActivateBoundaryUpdate}
            className="min-h-[48px] rounded-xl bg-[#895447] px-4 py-2 text-white font-bold"
          >
            Ativar atualização entre missões
          </button>
        </div>
      )}

      <section className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-4">
        {!run ? (
          <div className="flex flex-col gap-3">
            <p className="text-base">
              O motor Phaser completo e o catálogo de 20 missões entram em W04–W05. Aqui validamos o ciclo de run/checkpoint em IndexedDB.
            </p>
            <button
              type="button"
              data-testid="btn-start-run"
              onClick={handleStart}
              className="min-h-[52px] rounded-xl bg-[#895447] px-6 py-3 text-white font-bold w-fit focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              Iniciar Run Shell (M09)
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-bold" data-testid="play-step-label">
                {run.status === 'completed' ? 'Run concluída!' : currentStep.label}
              </p>
              <span className="text-sm font-semibold" data-testid="play-run-state">
                Passo {run.stepIndex}/3 · Status: {run.status} · Pack: {run.packVersion}
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              {currentStep.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  data-testid={`play-opt-${opt}`}
                  disabled={run.status !== 'active'}
                  onClick={() => handleOption(opt)}
                  className="min-h-[48px] min-w-[96px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-[#245B91]"
                >
                  {opt}
                </button>
              ))}
              <button
                type="button"
                data-testid="btn-pause-run"
                disabled={run.status === 'completed'}
                onClick={handlePauseToggle}
                className="min-h-[48px] rounded-xl bg-[#D7EAF4] px-5 py-3 font-semibold disabled:opacity-50"
              >
                {run.status === 'paused' ? 'Retomar' : 'Pausar'}
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
