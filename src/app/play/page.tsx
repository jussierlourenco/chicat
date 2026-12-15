'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService, type AppBootState } from '@/application/appService';
import type { AudioMetrics } from '@/adapters/audio';
import { HouseStage } from '@/components/HouseStage';
import { RepeatWithKitty } from '@/components/RepeatWithKitty';
import { GARDEN_MISSIONS, gardenWordId, type GardenMission } from '@/content/gardenCatalog';
import {
  MISSION_BY_ID,
  MVP_MISSIONS,
  MVP_SCENES,
  selectOptionsForCount,
  shuffledOptions,
  type ReviewTemplate,
  type SceneId,
} from '@/content/mvpCatalog';
import {
  buildShuffledTokenPool,
  getMechanicBehavior,
  isOrderedSequenceCorrect,
} from '@/game/mechanics/mechanicMeta';
import {
  DEFAULT_DIAGNOSTIC_ITEMS,
  evaluateDiagnosticResults,
  resolveStepScaffolding,
  type DiagnosticResponse,
} from '@/domain/diagnostic/diagnostic';
import { buildSessionPlan } from '@/domain/learning/engine';
import type { SchoolWordRecord } from '@/domain/types';

export default function PlayHousePage() {
  const [service] = useState(() => new AppApplicationService());
  const [boot, setBoot] = useState<AppBootState | null>(null);
  const [completedMissions, setCompletedMissions] = useState<string[]>([]);
  const [gardenCompletions, setGardenCompletions] = useState<string[]>([]);
  const [worldMode, setWorldMode] = useState<'home' | 'garden'>('home');
  const [activeGardenMission, setActiveGardenMission] = useState<GardenMission | null>(null);
  const [showOralPractice, setShowOralPractice] = useState(false);
  const [dueReviews, setDueReviews] = useState<Array<{ template: ReviewTemplate }>>([]);
  const [schoolWords, setSchoolWords] = useState<SchoolWordRecord[]>([]);
  const [schoolPracticeMode, setSchoolPracticeMode] = useState(false);
  const [schoolPracticeIndex, setSchoolPracticeIndex] = useState(0);
  const [selectedRoom, setSelectedRoom] = useState<SceneId>('S03');
  const [audio, setAudio] = useState<AudioMetrics>({
    unlocked: false,
    muted: false,
    isPlaying: false,
    playCount: 0,
    replayCount: 0,
    blockedBeforeGesture: 0,
    duplicatePrevented: 0,
  });
  const [statusMsg, setStatusMsg] = useState<string>('Explore os cômodos da casa ou comece uma missão!');
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [happySignal, setHappySignal] = useState(0);
  const [lastRewardText, setLastRewardText] = useState<string | null>(null);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);

  // G04 Put in Order sequential block selection
  const [orderedSelection, setOrderedSelection] = useState<number[]>([]);

  // Optional 10-item diagnostic mode
  const [diagnosticMode, setDiagnosticMode] = useState(false);
  const [diagIndex, setDiagIndex] = useState(0);
  const [diagResponses, setDiagResponses] = useState<DiagnosticResponse[]>([]);
  const [diagSummary, setDiagSummary] = useState<string | null>(null);

  // Review session mode (distinct contexts)
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const practiceBusy = useRef(false);
  const [practiceHelp, setPracticeHelp] = useState<string | null>(null);


  const reloadBoot = useCallback(async () => {
    const [snap, doneIds, due, sw, gardenDone] = await Promise.all([
      service.bootstrap(),
      service.getCompletedMissionIds(),
      service.getDueReviewTemplates(),
      service.getSchoolWords(),
      service.getGardenCompletions(),
    ]);
    setBoot(snap);
    setCompletedMissions(doneIds);
    setDueReviews(due.map((d) => ({ template: d.template })));
    setSchoolWords(sw);
    setGardenCompletions(gardenDone);
    setAudio(service.audio.getMetrics());
  }, [service]);

  useEffect(() => {
    service.pinGate.lock();
    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const updateMedia = () => setSystemReducedMotion(Boolean(mediaQuery?.matches));
    mediaQuery?.addEventListener?.('change', updateMedia);

    let visibleSince: number | null = !document.hidden ? performance.now() : null;

    Promise.all([
      service.bootstrap(),
      service.getCompletedMissionIds(),
      service.getDueReviewTemplates(),
      service.getSchoolWords(),
      service.getGardenCompletions(),
    ]).then(([state, doneIds, due, sw, gardenDone]) => {
      setBoot(state);
      setCompletedMissions(doneIds);
      setDueReviews(due.map((d) => ({ template: d.template })));
      setSchoolWords(sw);
      setGardenCompletions(gardenDone);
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
      <main className="mx-auto max-w-5xl px-4 py-8">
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
  const activeMission = (run ? MISSION_BY_ID.get(run.missionId) : undefined) ?? MISSION_BY_ID.get('M09')!;
  const currentStep = activeMission.steps[Math.min(run?.stepIndex ?? 0, activeMission.steps.length - 1)];
  const mechanic = getMechanicBehavior(activeMission.mechanic);
  const scaffolding = resolveStepScaffolding(profileLevel, consecutiveErrors);
  const visibleOptions = selectOptionsForCount(currentStep, scaffolding.optionCount, String(run?.seed ?? 0) + currentStep.id);
  const packVersion = boot.pack.activeVersion ?? 'v1';
  const reducedMotion = Boolean(boot.settings?.reducedMotion || systemReducedMotion);
  const supportMode = boot.settings?.support ?? 'auto';
  const showPtCue = supportMode === 'pt' || (supportMode === 'auto' && (usedHint || consecutiveErrors >= 1));
  const sessionPlan = buildSessionPlan(boot.settings?.sessionMinutes ?? 20, dueReviews.length);
  const activeMinutes = Math.floor((boot.activeSession?.activeMs ?? 0) / 60_000);
  const breakNudgeVisible = activeMinutes >= sessionPlan.breakSuggestionMinutes;

  const activeSceneId: SceneId = run ? activeMission.sceneId : worldMode === 'garden' ? 'S05' : selectedRoom;
  const stageBannerText = run
    ? currentStep.instructionEn
    : `${MVP_SCENES.find((s) => s.id === selectedRoom)?.titleEn ?? 'My Home'} — Choose a mission!`;

  const shuffledOrderPool = currentStep.orderedTokens
    ? buildShuffledTokenPool(currentStep.orderedTokens, currentStep.stepNumber)
    : [];

  const playStepAudio = async (isReplay = false) => {
    await service.audio.unlockByGesture();
    const textToSpeak = activeGardenMission ? activeGardenMission.speakPhraseEn : currentStep.instructionEn;
    const spoke = service.audio.speakEnglish(textToSpeak, { isReplay });
    const res = spoke
      ? 'played'
      : await service.audio.play(`/packs/${packVersion}/${currentStep.audioRelPath}`, {
          volume: boot.settings?.voiceVolume ?? 0.9,
          isReplay,
        });
    setAudio(service.audio.getMetrics());
    if (res === 'played') {
      setStatusMsg(isReplay ? 'Ouvindo novamente (sem penalidade).' : textToSpeak);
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

  const handleStartMission = async (missionId: string) => {
    const mission = MISSION_BY_ID.get(missionId) ?? MISSION_BY_ID.get('M09')!;
    await service.audio.unlockByGesture();
    setSelectedRoom(mission.sceneId);
    setConsecutiveErrors(0);
    setUsedHint(false);
    setOrderedSelection([]);
    setLastRewardText(null);
    setDiagnosticMode(false);
    setReviewMode(false);
    await service.startSampleShellRun(mission.id);
    await reloadBoot();
    const res = await service.audio.play(`/packs/${packVersion}/${mission.steps[0].audioRelPath}`, {
      volume: boot.settings?.voiceVolume ?? 0.9,
    });
    if (res === 'played') {
      service.audio.speakEnglish(mission.steps[0].instructionEn);
    }
    setAudio(service.audio.getMetrics());
    setStatusMsg(`Missão iniciada: ${mission.titleEn}`);
  };

  const handleOption = async (optionId: string) => {
    if (!run || run.status !== 'active') return;
    await service.audio.unlockByGesture();
    const isCorrect = optionId === currentStep.correctOptionId;
    const isFirstTry = consecutiveErrors === 0 && !usedHint;
    const assistance = scaffolding.revealAnswer ? 'reveal' : usedHint || consecutiveErrors >= 2 ? 'hint' : 'none';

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
      setOrderedSelection([]);
      setHappySignal((s) => s + 1);
      void service.audio.playSfx(`/packs/${packVersion}/audio/sfx-happy.mp3`, boot.settings?.sfxVolume ?? 0.8);

      if (outcome.status === 'committed' && outcome.run.status === 'completed') {
        const rewardId = outcome.reward?.rewardId ?? activeMission.rewardId;
        setLastRewardText(activeMission.rewardLabelPt);
        setStatusMsg(`Missão concluída! Recompensa única registrada: ${rewardId}.`);
      } else {
        setStatusMsg(`Muito bem! Checkpoint salvo no passo ${outcome.run.stepIndex}/${activeMission.steps.length}.`);
      }
      await reloadBoot();
      return;
    }

    const nextErr = consecutiveErrors + 1;
    setConsecutiveErrors(nextErr);
    const nextScaffold = resolveStepScaffolding(profileLevel, nextErr);
    void service.audio.playSfx(`/packs/${packVersion}/audio/sfx-hint.mp3`, boot.settings?.sfxVolume ?? 0.8);
    setStatusMsg(`${nextScaffold.feedbackEn} ${nextScaffold.feedbackPt}`);
    await reloadBoot();
  };

  const handleConfirmOrder = async () => {
    if (!currentStep.orderedTokens) return;
    const pickedTokens = orderedSelection.map((idx) => shuffledOrderPool[idx]);
    const ok = isOrderedSequenceCorrect(pickedTokens, currentStep.orderedTokens);
    await handleOption(ok ? currentStep.correctOptionId : pickedTokens.join(' ') || 'empty');
  };

  const handleHotspotTap = async (target: string) => {
    await service.audio.unlockByGesture();
    // Only objects with a matching visual identity can submit an answer.
    const spriteWords: Record<string, string> = {
      'spr-bed': 'bed', 'spr-book': 'book', 'spr-pillow-shirt': 'pillow',
      'spr-ball': 'ball', 'spr-s02-sofa': 'sofa', 'spr-s02-table-box': 'box',
      'spr-s02-bookshelf': 'book', 'spr-window': 'window', 'spr-lamp': 'lamp',
      'spr-s02-lamp': 'lamp', 'spr-s03-table': 'table', 'spr-s03-apple': 'apple',
      'spr-s03-banana': 'banana', 'spr-s03-bread': 'bread', 'spr-s03-juice': 'juice',
      'spr-bowl': 'bowl', 'spr-milk': 'milk', 'spr-s04-brushes': 'brush',
      'spr-s04-soap-towel': 'towel', 'spr-s05-tree': 'tree', 'spr-s05-bird-bfly': 'bird',
      'spr-s05-bush-sun': 'sun',
    };
    const word = spriteWords[target];
    if (run?.status === 'active' && !mechanic.usesSequenceBlocks && word &&
        visibleOptions.some((opt) => opt.id === word)) {
      await handleOption(word);
      return;
    }
    setHappySignal((s) => s + 1);
    setStatusMsg('Explore os objetos e escolha a resposta abaixo!');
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

  const roomMissions = MVP_MISSIONS.filter((m) => m.sceneId === selectedRoom);

  return (
    <main className="mx-auto max-w-6xl px-4 py-4 flex flex-col gap-4">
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
            <h1 className="text-lg sm:text-xl font-bold">
              {run ? `${activeMission.id} — ${activeMission.titleEn}` : 'My Home — Mapa de Aventuras'}
            </h1>
            <p className="text-xs text-[#3C3433]/80">
              {run
                ? `${activeMission.titlePt} · Mecânica ${activeMission.mechanic} (${mechanic.titlePt}) · Nível ${profileLevel}`
                : `${completedMissions.length}/20 missões concluídas · Nível ${profileLevel}`}
            </p>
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
              setReviewMode(false);
              setSchoolPracticeMode(false);
              setDiagIndex(0);
              setDiagResponses([]);
              setDiagSummary(null);
            }}
            className="min-h-[48px] rounded-xl bg-white px-4 py-2 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            {diagnosticMode ? 'Voltar ao Mapa' : 'Diagnóstico Lúdico'}
          </button>
          {schoolWords.length > 0 && (
            <button
              type="button"
              data-testid="btn-open-school-practice"
              onClick={() => {
                setSchoolPracticeMode((m) => !m);
                setDiagnosticMode(false);
                setReviewMode(false);
                setSchoolPracticeIndex(0);
              }}
              className="min-h-[48px] rounded-xl bg-[#EBC56D] px-4 py-2 text-sm font-bold text-[#3C3433] focus-visible:outline-3 focus-visible:outline-[#245B91]"
            >
              {schoolPracticeMode ? 'Voltar ao Mapa' : `Palavras da Escola (${schoolWords.length})`}
            </button>
          )}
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
                Voltar ao mapa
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
      ) : reviewMode && dueReviews.length > 0 ? (
        <section data-testid="review-panel" className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Revisão em novo contexto ({reviewIndex + 1}/{dueReviews.length})</h2>
            <button
              type="button"
              onClick={() => setReviewMode(false)}
              className="min-h-[44px] rounded-xl bg-[#D7EAF4] px-4 py-2 font-semibold"
            >
              Fechar revisão
            </button>
          </div>
          {(() => {
            const tpl = dueReviews[Math.min(reviewIndex, dueReviews.length - 1)].template;
            return (
              <div className="flex flex-col gap-3">
                <p className="text-xl font-bold">Ouça e encontre o objeto.</p>
                <button type="button" onClick={async()=>{await service.audio.unlockByGesture(); service.audio.speakEnglish(tpl.promptEn);}}>🔊 Ouvir revisão</button>
                <button type="button" onClick={()=>setPracticeHelp(tpl.id)}>Ver ajuda</button>
                {practiceHelp === tpl.id && <p>Ajuda · {tpl.promptPt}</p>}
                <div className="flex flex-wrap gap-3">
                  {selectOptionsForCount(tpl, scaffolding.optionCount, tpl.id).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={async () => {
                        await service.audio.unlockByGesture();
                        if (practiceBusy.current) return;
                        const ok = opt.id === tpl.correctOptionId;
                        practiceBusy.current = true;
                        try {
                          await service.recordPractice({ itemId: tpl.id, wordId: tpl.wordId, contextId: tpl.contextId,
                            selectedOptionId: opt.id, correct: ok, firstAttempt: practiceHelp !== tpl.id,
                            assistance: practiceHelp === tpl.id ? 'hint' : 'none', skill: tpl.skill });
                        } catch { setStatusMsg('Não foi possível salvar a revisão. Tente novamente.'); return; }
                        finally { practiceBusy.current = false; }
                        if (!ok) setPracticeHelp(tpl.id);
                        else setPracticeHelp(null);
                        setStatusMsg(ok ? 'Muito bem! Revisão salva.' : 'Tente de novo. Ouça a pista novamente.');
                        if (ok) {
                          if (reviewIndex + 1 >= dueReviews.length) {
                            setReviewMode(false);
                          } else {
                            setReviewIndex((i) => i + 1);
                          }
                        }
                      }}
                      className="min-h-[52px] min-w-[100px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold"
                    >
                      {opt.labelEn}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </section>
      ) : schoolPracticeMode && schoolWords.length > 0 ? (
        <section
          data-testid="school-practice-panel"
          className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">
              Palavras da Escola ({schoolPracticeIndex + 1}/{schoolWords.length})
            </h2>
            <button
              type="button"
              onClick={() => setSchoolPracticeMode(false)}
              className="min-h-[44px] rounded-xl bg-[#D7EAF4] px-4 py-2 font-semibold"
            >
              Fechar prática
            </button>
          </div>
          {(() => {
            const current = schoolWords[Math.min(schoolPracticeIndex, schoolWords.length - 1)];
            const otherMeanings = schoolWords
              .filter((w) => w.id !== current.id)
              .map((w) => w.meaningPt);
            const fallbacks = ['maçã', 'livro', 'estrela', 'sol'].filter((m) => m !== current.meaningPt);
            const distractors = [...otherMeanings, ...fallbacks].slice(0, 2);
            const options = [current.meaningPt, ...distractors].sort();
            return (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-2xl font-bold text-[#895447]">{current.wordEn}</p>
                  <button
                    type="button"
                    onClick={() => {
                      service.audio.unlockByGesture();
                      void service.audio.speakEnglish(current.wordEn);
                    }}
                    className="min-h-[44px] rounded-xl bg-[#D7EAF4] px-4 py-2 text-sm font-bold"
                  >
                    Ouvir em inglês
                  </button>
                </div>
                <p className="text-sm text-[#3C3433]/80">Toque no significado correspondente:</p>
                <div className="flex flex-wrap gap-3">
                  {options.map((meaning) => (
                    <button
                      key={meaning}
                      type="button"
                      data-testid={`school-opt-${meaning}`}
                      onClick={async () => {
                        await service.audio.unlockByGesture();
                        if (meaning === current.meaningPt) {
                          const updated = await service.markSchoolWordPracticed(current.id);
                          setSchoolWords(updated);
                          setHappySignal((s) => s + 1);
                          void service.audio.playSfx('happy');
                          setStatusMsg(`Muito bem! "${current.wordEn}" = "${current.meaningPt}"!`);
                          if (schoolPracticeIndex + 1 >= schoolWords.length) {
                            setSchoolPracticeMode(false);
                          } else {
                            setSchoolPracticeIndex((i) => i + 1);
                          }
                        } else {
                          void service.audio.playSfx('tap');
                          setStatusMsg(`Quase! Ouça "${current.wordEn}" novamente e tente outro cartão.`);
                        }
                      }}
                      className="min-h-[52px] min-w-[120px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold"
                    >
                      {meaning}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <section className="lg:col-span-8 flex flex-col gap-3">
            <HouseStage
              packVersion={packVersion}
              sceneId={activeSceneId}
              avatarId={boot.profile.avatarId}
              bannerText={stageBannerText}
              reducedMotion={reducedMotion}
              paused={run?.status === 'paused'}
              happySignal={happySignal}
              onHotspotTap={handleHotspotTap}
            />
          </section>

          <section className="lg:col-span-4 rounded-3xl bg-white/95 p-5 border-2 border-[#4A3728]/15 flex flex-col gap-4 shadow-md">
            <div role="status" aria-live="polite" data-testid="play-status" className="rounded-xl bg-[#F6D6C8]/65 px-4 py-3 font-medium">
              {statusMsg}
            </div>

            {lastRewardText && (
              <div data-testid="reward-celebration" className="rounded-xl bg-[#EBC56D]/50 px-4 py-3 font-bold">
                ★ {lastRewardText}
              </div>
            )}

            {!run ? (
              <div className="flex flex-col gap-4" data-testid="my-home-map">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Escolha o mundo">
                  <button
                    type="button"
                    data-testid="btn-world-home"
                    onClick={() => {
                      setWorldMode('home');
                      setActiveGardenMission(null);
                      setShowOralPractice(false);
                    }}
                    className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-bold ${
                      worldMode === 'home' ? 'bg-[#895447] text-white' : 'bg-[#FFF8EE] text-[#3C3433] border border-[#895447]/25'
                    }`}
                  >
                    Mundo 1: My Home ({completedMissions.length}/20)
                  </button>
                  <button
                    type="button"
                    data-testid="btn-world-garden"
                    onClick={() => {
                      setWorldMode('garden');
                      setShowOralPractice(false);
                    }}
                    className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-bold ${
                      worldMode === 'garden' ? 'bg-[#4E7A51] text-white' : 'bg-[#D5E9D4] text-[#3C3433]'
                    }`}
                  >
                    Mundo 2: My Garden ({gardenCompletions.length}/10)
                  </button>
                </div>

                {worldMode === 'garden' ? (
                  activeGardenMission ? (
                    <div data-testid="garden-mission-runner" className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-bold text-base">
                          {activeGardenMission.id} · {activeGardenMission.titleEn}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveGardenMission(null);
                            setShowOralPractice(false);
                          }}
                          className="min-h-[44px] rounded-xl bg-[#D7EAF4] px-3 py-1.5 text-xs font-bold"
                        >
                          Voltar ao Jardim
                        </button>
                      </div>
                      <p className="text-lg font-bold text-[#3C3433]">Ouça a pista do jardim.</p>
                      <button type="button" onClick={async()=>{await service.audio.unlockByGesture(); service.audio.speakEnglish(activeGardenMission.promptEn);}}>🔊 Ouvir pista</button>
                      <button type="button" onClick={()=>setPracticeHelp(activeGardenMission.id)}>Ver ajuda</button>
                      {practiceHelp === activeGardenMission.id && <p>Ajuda · {activeGardenMission.promptPt}</p>}
                      <div className="flex flex-wrap gap-2">
                        {shuffledOptions(activeGardenMission.options, activeGardenMission.id).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`garden-opt-${opt.id}`}
                            onClick={async () => {
                              await service.audio.unlockByGesture();
                              if (practiceBusy.current) return;
                              const ok = opt.id === activeGardenMission.targetWordEn;
                              practiceBusy.current = true;
                              try {
                                await service.recordPractice({ itemId: activeGardenMission.id,
                                  wordId: gardenWordId(activeGardenMission.targetWordEn),
                                  contextId: `garden-${activeGardenMission.id}`, selectedOptionId: opt.id,
                                  correct: ok, firstAttempt: practiceHelp !== activeGardenMission.id,
                                  assistance: practiceHelp === activeGardenMission.id ? 'hint' : 'none' });
                              } catch { setStatusMsg('Não foi possível salvar a tentativa.'); return; }
                              finally { practiceBusy.current = false; }
                              if (ok) {
                                setPracticeHelp(null);
                                const updated = await service.completeGardenMission(activeGardenMission.id);
                                setGardenCompletions(updated);
                                setHappySignal((s) => s + 1);
                                setLastRewardText(activeGardenMission.rewardLabelPt);
                                service.audio.speakEnglish(activeGardenMission.speakPhraseEn);
                                setStatusMsg(`Muito bem! ${activeGardenMission.speakPhraseEn}`);
                              } else {
                                void service.audio.playSfx('/packs/v1/audio/tap.wav', 0.5);
                                setPracticeHelp(activeGardenMission.id);
                                setStatusMsg('Quase! Ouça a pista novamente ou consulte a ajuda.');
                              }
                            }}
                            className="min-h-[52px] min-w-[104px] rounded-2xl bg-[#4E7A51] px-4 py-2.5 text-white font-bold"
                          >
                            {opt.labelEn}
                          </button>
                        ))}
                      </div>

                      <RepeatWithKitty
                        phraseEn={activeGardenMission.speakPhraseEn}
                        onListenModel={() => {
                          service.audio.unlockByGesture();
                          service.audio.speakEnglish(activeGardenMission.speakPhraseEn);
                        }}
                        onFinished={() => {
                          setActiveGardenMission(null);
                          setStatusMsg('Ótima aventura no Jardim!');
                        }}
                      />
                    </div>
                  ) : (
                    <div data-testid="garden-missions-list" className="flex flex-col gap-2">
                      {GARDEN_MISSIONS.map((gm) => {
                        const done = gardenCompletions.includes(gm.id);
                        return (
                          <button
                            key={gm.id}
                            type="button"
                            data-testid={`btn-start-garden-${gm.id}`}
                            onClick={() => {
                              setActiveGardenMission(gm);
                              service.audio.unlockByGesture();
                              service.audio.speakEnglish(gm.speakPhraseEn);
                              setStatusMsg(gm.promptEn);
                            }}
                            className="min-h-[52px] flex items-center justify-between rounded-xl border border-[#4E7A51]/30 bg-[#FFF8EE] px-4 py-2.5 text-left font-semibold"
                          >
                            <span>
                              {gm.id} · {gm.titleEn}
                            </span>
                            <span className={`text-xs rounded-full px-2.5 py-1 ${done ? 'bg-[#D5E9D4]' : 'bg-[#F6D6C8]'}`}>
                              {done ? 'Concluída' : 'Jogar'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {MVP_SCENES.map((scene) => (
                        <button
                          key={scene.id}
                          type="button"
                          data-testid={`room-tab-${scene.id}`}
                          onClick={() => setSelectedRoom(scene.id)}
                          className={`min-h-[44px] rounded-xl px-3.5 py-2 text-sm font-bold focus-visible:outline-3 focus-visible:outline-[#245B91] ${
                            selectedRoom === scene.id
                              ? 'bg-[#895447] text-white'
                              : 'bg-[#D7EAF4] text-[#3C3433]'
                          }`}
                        >
                          {scene.titlePt}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col gap-2">
                      {roomMissions.map((m) => {
                        const done = completedMissions.includes(m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            data-testid={`btn-start-mission-${m.id}`}
                            onClick={() => handleStartMission(m.id)}
                            className="min-h-[52px] flex items-center justify-between rounded-xl border border-[#895447]/25 bg-[#FFF8EE] px-4 py-2.5 text-left font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
                          >
                            <span>
                              {m.id} · {m.titleEn} <span className="text-xs opacity-75">({m.mechanic})</span>
                            </span>
                            <span className={`text-xs rounded-full px-2.5 py-1 ${done ? 'bg-[#D5E9D4]' : 'bg-[#F6D6C8]'}`}>
                              {done ? 'Concluída' : 'Jogar'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1 border-t border-[#3C3433]/10">
                      <button
                        type="button"
                        data-testid="btn-start-run"
                        onClick={() => handleStartMission('M09')}
                        className="min-h-[52px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold focus-visible:outline-3 focus-visible:outline-[#245B91]"
                      >
                        Começar M09 (Água para a gatinha)
                      </button>
                      {dueReviews.length > 0 && (
                        <button
                          type="button"
                          data-testid="btn-start-review"
                          onClick={() => {
                            setReviewMode(true);
                            setReviewIndex(0);
                          }}
                          className="min-h-[52px] rounded-xl bg-[#D5E9D4] px-4 py-3 font-bold"
                        >
                          Revisar ({dueReviews.length})
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xl font-bold" data-testid="play-step-label">
                    {currentStep.instructionEn}
                  </p>
                  <span className="text-sm font-semibold" data-testid="play-run-state">
                    Passo {run.stepIndex}/{activeMission.steps.length} · Status: {run.status} · Pack: {run.packVersion}
                  </span>
                </div>

                {mechanic.usesStoryCard && currentStep.storyCaptionEn && (
                  <p data-testid="story-frame-caption" className="rounded-xl bg-[#FFF8EE] border border-[#895447]/20 px-4 py-3 text-base italic">
                    “{currentStep.storyCaptionEn}”
                  </p>
                )}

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
                ) : mechanic.usesSequenceBlocks && currentStep.orderedTokens ? (
                  <div data-testid="g04-sequence-builder" className="flex flex-col gap-3">
                    <div className="rounded-xl bg-[#FFF8EE] border border-[#3C3433]/20 px-4 py-3 min-h-[52px] font-bold">
                      Frase:{' '}
                      {orderedSelection.length > 0
                        ? orderedSelection.map((i) => shuffledOrderPool[i]).join(' ')
                        : '(toque nos blocos abaixo na ordem)'}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {shuffledOrderPool.map((tok, idx) => {
                        const used = orderedSelection.includes(idx);
                        return (
                          <button
                            key={`${tok}-${idx}`}
                            type="button"
                            data-testid={`play-seq-block-${tok}`}
                            disabled={used}
                            onClick={() => setOrderedSelection((prev) => [...prev, idx])}
                            className="min-h-[52px] min-w-[88px] rounded-xl bg-[#D7EAF4] px-4 py-2 font-bold text-[#3C3433] disabled:opacity-40 focus-visible:outline-3 focus-visible:outline-[#245B91]"
                          >
                            {tok}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        data-testid="btn-seq-undo"
                        onClick={() => setOrderedSelection((prev) => prev.slice(0, -1))}
                        className="min-h-[48px] rounded-xl bg-[#F6D6C8] px-4 py-2 font-semibold"
                      >
                        Desfazer
                      </button>
                      <button
                        type="button"
                        data-testid="btn-seq-confirm"
                        onClick={handleConfirmOrder}
                        className="min-h-[48px] rounded-xl bg-[#895447] px-5 py-2 text-white font-bold"
                      >
                        Confirmar ordem
                      </button>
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
                          className={`min-h-[60px] min-w-[112px] rounded-2xl border-2 px-5 py-3 font-extrabold text-lg shadow-sm active:scale-95 transition-transform focus-visible:outline-3 focus-visible:outline-[#245B91] ${
                            isRevealed
                              ? 'bg-[#D5E9D4] border-[#4A3728] text-[#3C3433] ring-4 ring-[#D97757]'
                              : 'bg-[#D97757] border-[#4A3728]/20 text-white hover:bg-[#c86647]'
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
                  <button
                    type="button"
                    data-testid="btn-toggle-oral"
                    onClick={() => setShowOralPractice((v) => !v)}
                    className="min-h-[48px] rounded-xl bg-[#EBC56D]/60 px-4 py-2 font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
                  >
                    {showOralPractice ? 'Fechar fala' : 'Falar (opcional)'}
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

                {showOralPractice && (
                  <RepeatWithKitty
                    phraseEn={currentStep.instructionEn}
                    onListenModel={() => playStepAudio(true)}
                    onFinished={() => setShowOralPractice(false)}
                  />
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
