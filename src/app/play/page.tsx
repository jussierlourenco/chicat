'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService, type AppBootState } from '@/application/appService';
import type { AudioMetrics } from '@/adapters/audio';
import { KitchenStage } from '@/components/KitchenStage';
import { M09_MISSION, selectOptionsForCount } from '@/content/m09Slice';
import {
  DEFAULT_DIAGNOSTIC_ITEMS,
  evaluateDiagnosticResults,
  resolveStepScaffolding,
  type DiagnosticResponse,
} from '@/domain/diagnostic/diagnostic';
import { buildSessionPlan } from '@/domain/learning/engine';

export default function PlayM09Page() {
  const [service] = useState(() => new AppApplicationService());
  const [boot, setBoot] = useState<AppBootState | null>(null);
  const [audio, setAudio] = useState<AudioMetrics>({
    unlocked: false,
    muted: false,
    isPlaying: false,
    playCount: 0,
    replayCount: 0,
    blockedBeforeGesture: 0,
    duplicatePrevented: 0,
  });
  const [statusMsg, setStatusMsg] = useState<string>('Pronta para brincar na cozinha com a gatinha!');
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [happySignal, setHappySignal] = useState(0);
  const [lastRewardText, setLastRewardText] = useState<string | null>(null);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);

  // Optional 10-item diagnostic mode
  const [diagnosticMode, setDiagnosticMode] = useState(false);
  const [diagIndex, setDiagIndex] = useState(0);
  const [diagResponses, setDiagResponses] = useState<DiagnosticResponse[]>([]);
  const [diagSummary, setDiagSummary] = useState<string | null>(null);

  const reloadBoot = useCallback(async () => {
    const snap = await service.bootstrap();
    setBoot(snap);
    setAudio(service.audio.getMetrics());
  }, [service]);

  useEffect(() => {
    service.pinGate.lock();
    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const updateMedia = () => setSystemReducedMotion(Boolean(mediaQuery?.matches));
    mediaQuery?.addEventListener?.('change', updateMedia);

    let visibleSince: number | null = !document.hidden ? performance.now() : null;

    service.bootstrap().then((state) => {
      setBoot(state);
      setSystemReducedMotion(Boolean(mediaQuery?.matches));
      setAudio(service.audio.getMetrics());
    });

    const handleVisibility = async () => {
      service.audio.stopAll();
      setAudio(service.audio.getMetrics());
      const snap = await service.bootstrap();
      if (document.hidden) {
        if (visibleSince !== null && snap.activeSession) {
          const delta = Math.max(0, performance.now() - visibleSince);
          visibleSince = null;
          await service.recordActiveElapsed(snap.activeSession.id, delta, 'paused');
        }
        if (snap.activeRun && snap.activeRun.status === 'active') {
          await service.pauseRun(snap.activeRun.id);
        }
        setStatusMsg('App em background: tempo ativo pausado (BR-007).');
      } else {
        visibleSince = performance.now();
        await reloadBoot();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      mediaQuery?.removeEventListener?.('change', updateMedia);
      document.removeEventListener('visibilitychange', handleVisibility);
      service.audio.stopAll();
    };
  }, [service, reloadBoot]);

  if (!boot) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8">
        <p className="font-semibold">Carregando aventura...</p>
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

  const profileLevel = boot.profile.level;
  const run = boot.activeRun;
  const packVersion = boot.pack.activeVersion ?? 'v1';
  const currentStep = M09_MISSION.steps[Math.min(run?.stepIndex ?? 0, M09_MISSION.steps.length - 1)];
  const scaffolding = resolveStepScaffolding(profileLevel, consecutiveErrors);
  const visibleOptions = selectOptionsForCount(currentStep, scaffolding.optionCount);
  const reducedMotion = Boolean(boot.settings?.reducedMotion || systemReducedMotion);
  const supportMode = boot.settings?.support ?? 'auto';
  const showPtCue = supportMode === 'pt' || (supportMode === 'auto' && (usedHint || consecutiveErrors >= 1));
  const sessionPlan = buildSessionPlan(boot.settings?.sessionMinutes ?? 20, 0);
  const activeMinutes = Math.floor((boot.activeSession?.activeMs ?? 0) / 60_000);
  const breakNudgeVisible = activeMinutes >= sessionPlan.breakSuggestionMinutes;

  const playStepAudio = async (isReplay = false) => {
    await service.audio.unlockByGesture();
    const res = await service.audio.play(`/packs/${packVersion}/${currentStep.audioRelPath}`, {
      volume: boot.settings?.voiceVolume ?? 0.9,
      isReplay,
    });
    setAudio(service.audio.getMetrics());
    if (res === 'played') {
      setStatusMsg(isReplay ? 'Ouvindo novamente (sem penalidade).' : currentStep.instructionEn);
    } else if (res === 'deduped') {
      setStatusMsg('Áudio já em reprodução (sem som duplicado).');
    } else if (res === 'muted') {
      setStatusMsg('Som silenciado; instrução exibida na tela.');
    }
  };

  const handleToggleMute = () => {
    const next = !audio.muted;
    service.audio.setMuted(next);
    setAudio(service.audio.getMetrics());
    setStatusMsg(next ? 'Som silenciado.' : 'Som ativado.');
  };

  const handleStart = async () => {
    await service.audio.unlockByGesture();
    setConsecutiveErrors(0);
    setUsedHint(false);
    setLastRewardText(null);
    await service.startSampleShellRun(M09_MISSION.id);
    await reloadBoot();
    await service.audio.play(`/packs/${packVersion}/${M09_MISSION.steps[0].audioRelPath}`, {
      volume: boot.settings?.voiceVolume ?? 0.9,
    });
    setAudio(service.audio.getMetrics());
    setStatusMsg(`Missão iniciada: ${M09_MISSION.titleEn}`);
  };

  const handleOption = async (optionId: string) => {
    if (!run || run.status !== 'active') return;
    await service.audio.unlockByGesture();
    const isCorrect = optionId === currentStep.correctOptionId;
    const isFirstTry = consecutiveErrors === 0 && !usedHint;
    const assistance = scaffolding.revealAnswer ? 'reveal' : usedHint || consecutiveErrors >= 2 ? 'hint' : 'none';

    // Commit atomically to IDB BEFORE visual celebration feedback (03-APP-FLOW.md)
    const outcome = await service.submitMissionStep({
      selectedOptionId: optionId,
      correct: isCorrect,
      assistance,
      firstAttempt: isFirstTry,
    });

    if (outcome.status === 'conflict') {
      setStatusMsg(outcome.reason);
      return;
    }

    if (isCorrect) {
      setConsecutiveErrors(0);
      setUsedHint(false);
      setHappySignal((s) => s + 1);
      await service.audio.play(`/packs/${packVersion}/audio/sfx-happy.mp3`, {
        volume: boot.settings?.sfxVolume ?? 0.8,
      });

      if (outcome.status === 'committed' && outcome.run.status === 'completed') {
        const rewardId = outcome.reward?.rewardId ?? M09_MISSION.rewardId;
        setLastRewardText(M09_MISSION.rewardLabelPt);
        setStatusMsg(`Missão concluída! Recompensa única registrada: ${rewardId}.`);
      } else {
        setStatusMsg(`Muito bem! Checkpoint salvo no passo ${outcome.run.stepIndex}/3.`);
      }
      await reloadBoot();
      return;
    }

    const nextErr = consecutiveErrors + 1;
    setConsecutiveErrors(nextErr);
    const nextScaffold = resolveStepScaffolding(profileLevel, nextErr);
    await service.audio.play(`/packs/${packVersion}/audio/sfx-hint.mp3`, {
      volume: boot.settings?.sfxVolume ?? 0.8,
    });
    setStatusMsg(`${nextScaffold.feedbackEn} ${nextScaffold.feedbackPt}`);
    await reloadBoot();
  };

  const handleHotspotTap = async (target: 'kitten' | 'water-bowl' | 'table') => {
    await service.audio.unlockByGesture();
    if (!run || run.status !== 'active') {
      setHappySignal((s) => s + 1);
      setStatusMsg('A gatinha gostou do carinho!');
      return;
    }
    const matching = visibleOptions.find((opt) => opt.hotspotTarget === target);
    if (matching) {
      await handleOption(matching.id);
    } else {
      setHappySignal((s) => s + 1);
      setStatusMsg('Explore os objetos e escolha a palavra abaixo!');
    }
  };

  const handlePauseToggle = async () => {
    if (!run) return;
    if (run.status === 'active') {
      service.audio.stopAll();
      await service.pauseRun(run.id);
      setStatusMsg('Missão pausada — checkpoint preservado.');
    } else if (run.status === 'paused') {
      await service.resumeRun(run.id);
      setStatusMsg('Missão retomada no ponto salvo.');
    }
    await reloadBoot();
  };

  const handleActivateBoundaryUpdate = async () => {
    if (!boot.pack.stagedVersion) return;
    const res = await service.activateStagedUpdate(boot.pack.stagedVersion);
    setStatusMsg(
      res.ok
        ? `Pacote atualizado com segurança para ${res.activeVersion} na fronteira da missão.`
        : res.reason
    );
    await reloadBoot();
  };

  const handleDiagnosticChoice = async (option: string) => {
    const item = DEFAULT_DIAGNOSTIC_ITEMS[diagIndex];
    const nextResponses = [
      ...diagResponses,
      { itemId: item.id, independentCorrect: option === item.correctOption },
    ];
    setDiagResponses(nextResponses);
    if (diagIndex + 1 >= DEFAULT_DIAGNOSTIC_ITEMS.length) {
      const evaluation = evaluateDiagnosticResults(nextResponses);
      await service.applyDiagnosticLevel(evaluation.recommendedLevel);
      setDiagSummary(evaluation.summaryMessagePt);
      await reloadBoot();
    } else {
      setDiagIndex((i) => i + 1);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-4 flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#D7EAF4] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            data-testid="play-home-link"
            onClick={() => service.audio.stopAll()}
            className="min-h-[48px] inline-flex items-center rounded-xl bg-white px-4 py-2 font-bold focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            Home
          </Link>
          <div>
            <h1 className="text-lg sm:text-xl font-bold">{M09_MISSION.titleEn}</h1>
            <p className="text-xs text-[#3C3433]/80">{M09_MISSION.titlePt} · Nível {boot.profile.level}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="btn-audio-listen"
            onClick={() => playStepAudio(audio.unlocked)}
            className="min-h-[48px] rounded-xl bg-[#895447] px-4 py-2 text-white font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            {audio.unlocked ? 'Ouvir novamente' : 'Ouvir instrução'}
          </button>
          <button
            type="button"
            data-testid="btn-audio-mute"
            onClick={handleToggleMute}
            className="min-h-[48px] rounded-xl bg-[#F6D6C8] px-4 py-2 font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            {audio.muted ? 'Ativar som' : 'Silenciar'}
          </button>
          <button
            type="button"
            data-testid="btn-toggle-diagnostic"
            onClick={() => {
              setDiagnosticMode((d) => !d);
              setDiagIndex(0);
              setDiagResponses([]);
              setDiagSummary(null);
            }}
            className="min-h-[48px] rounded-xl bg-white px-4 py-2 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            {diagnosticMode ? 'Voltar para M09' : 'Diagnóstico Lúdico'}
          </button>
          <span data-testid="play-active-pack" className="rounded-full bg-[#FFF8EE] px-3 py-1.5 text-sm font-semibold">
            Pack ativo: {packVersion}
          </span>
        </div>
      </header>

      {breakNudgeVisible && (
        <div role="status" className="rounded-xl bg-[#D5E9D4] px-4 py-3 text-sm font-semibold">
          Que tal beber água e descansar um pouquinho? Você pode pausar ou sair quando quiser.
        </div>
      )}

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

      {diagnosticMode ? (
        <section
          data-testid="diagnostic-panel"
          className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-4"
        >
          <h2 className="text-xl font-bold">Diagnóstico Lúdico Opcional (10 itens)</h2>
          {diagSummary ? (
            <div className="flex flex-col gap-3">
              <p data-testid="diagnostic-summary" className="text-lg font-semibold text-[#3C3433]">
                {diagSummary}
              </p>
              <button
                type="button"
                onClick={() => setDiagnosticMode(false)}
                className="min-h-[48px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold w-fit"
              >
                Explorar M09 agora
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-sm font-semibold">
                Item {diagIndex + 1}/{DEFAULT_DIAGNOSTIC_ITEMS.length}
              </p>
              <p className="text-xl font-bold">{DEFAULT_DIAGNOSTIC_ITEMS[diagIndex].promptEn}</p>
              <div className="flex flex-wrap gap-3">
                {DEFAULT_DIAGNOSTIC_ITEMS[diagIndex].options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    data-testid={`diag-opt-${opt}`}
                    onClick={() => handleDiagnosticChoice(opt)}
                    className="min-h-[52px] min-w-[110px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <section className="lg:col-span-7 flex flex-col gap-3">
            <KitchenStage
              packVersion={packVersion}
              reducedMotion={reducedMotion}
              paused={run?.status === 'paused'}
              stepIndex={run?.stepIndex ?? 0}
              happySignal={happySignal}
              onHotspotTap={handleHotspotTap}
            />
          </section>

          <section className="lg:col-span-5 rounded-2xl bg-white/95 p-5 border border-[#3C3433]/15 flex flex-col gap-4">
            <div role="status" aria-live="polite" data-testid="play-status" className="rounded-xl bg-[#F6D6C8]/65 px-4 py-3 font-medium">
              {statusMsg}
            </div>

            {lastRewardText && (
              <div data-testid="reward-celebration" className="rounded-xl bg-[#EBC56D]/50 px-4 py-3 font-bold">
                ★ {lastRewardText}
              </div>
            )}

            {!run ? (
              <div className="flex flex-col gap-3">
                <p className="text-base">
                  A gatinha está com sede na cozinha. Vamos ajudar juntas!
                </p>
                <button
                  type="button"
                  data-testid="btn-start-run"
                  onClick={handleStart}
                  className="min-h-[56px] rounded-2xl bg-[#895447] px-6 py-3 text-white text-lg font-bold w-fit focus-visible:outline-3 focus-visible:outline-[#245B91]"
                >
                  Começar M09
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xl font-bold" data-testid="play-step-label">
                    {currentStep.instructionEn}
                  </p>
                  <span className="text-sm font-semibold" data-testid="play-run-state">
                    Passo {run.stepIndex}/3 · Status: {run.status} · Pack: {run.packVersion}
                  </span>
                </div>

                {showPtCue && (
                  <p data-testid="play-pt-cue" className="text-sm rounded-lg bg-[#D7EAF4]/60 px-3 py-2 font-medium">
                    Ajuda: {currentStep.instructionPt}
                  </p>
                )}

                {scaffolding.highlightHint && (
                  <p data-testid="play-clue-banner" className="text-sm rounded-lg bg-[#D5E9D4] px-3 py-2 font-semibold">
                    Pista: {currentStep.hintEn} ({currentStep.hintPt})
                  </p>
                )}

                {run.status === 'paused' ? (
                  <div
                    data-testid="pause-overlay"
                    className="rounded-xl bg-[#D7EAF4]/70 p-4 flex flex-col gap-3"
                  >
                    <p className="font-bold">Jogo pausado com segurança.</p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        data-testid="btn-pause-run"
                        onClick={handlePauseToggle}
                        className="min-h-[48px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold"
                      >
                        Retomar
                      </button>
                      <Link
                        href="/"
                        className="min-h-[48px] inline-flex items-center rounded-xl bg-white px-5 py-3 font-semibold"
                      >
                        Sair para Home
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {visibleOptions.map((opt) => {
                      const isRevealed = scaffolding.revealAnswer && opt.id === currentStep.correctOptionId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`play-opt-${opt.id}`}
                          disabled={run.status !== 'active'}
                          onClick={() => handleOption(opt.id)}
                          className={`min-h-[56px] min-w-[104px] rounded-xl px-5 py-3 font-bold text-lg focus-visible:outline-3 focus-visible:outline-[#245B91] ${
                            isRevealed
                              ? 'bg-[#D5E9D4] text-[#3C3433] ring-4 ring-[#895447]'
                              : 'bg-[#895447] text-white'
                          }`}
                        >
                          {opt.labelEn}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-1 border-t border-[#3C3433]/10">
                  <button
                    type="button"
                    data-testid="btn-help-cue"
                    onClick={() => setUsedHint(true)}
                    className="min-h-[48px] rounded-xl bg-[#D5E9D4] px-4 py-2 font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
                  >
                    Ajuda PT
                  </button>
                  {run.status === 'active' && (
                    <button
                      type="button"
                      data-testid="btn-pause-run"
                      onClick={handlePauseToggle}
                      className="min-h-[48px] rounded-xl bg-[#D7EAF4] px-4 py-2 font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
                    >
                      Pausar
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
