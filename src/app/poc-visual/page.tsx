'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService, type AppBootState } from '@/application/appService';
import { VisualPocStage } from '@/components/VisualPocStage';
import type { VisualPocTelemetry } from '@/game/VisualPocScene';

const W01A_CRITERIA: ReadonlyArray<[string, string]> = [
  ['layers', 'Cenário 5 camadas'],
  ['kitten-idle', 'Gatinha respira/pisca'],
  ['kitten-move', 'Gatinha anda/pula'],
  ['kitten-sleep', 'Gatinha dorme (Zzz)'],
  ['explorer-anim', 'Avatar animado'],
  ['drawer', 'Armário abre/fecha'],
  ['drag', 'Objetos arrastáveis'],
  ['object-interaction', 'Gatinha + objetos'],
  ['lighting', 'Luz/janela/FX'],
  ['fps', 'Telemetria FPS iPad'],
];

export default function VisualPocPage() {
  const [service] = useState(() => new AppApplicationService());
  const [boot, setBoot] = useState<AppBootState | null>(null);
  const [telemetry, setTelemetry] = useState<VisualPocTelemetry>({
    fps: 60,
    lastWordEn: 'bedroom',
    lastActionPt: 'Carregando objetos do quarto...',
    drawerOpen: false,
    lampOn: true,
    windowOpen: true,
    kittenSleeping: false,
    discovered: ['layers', 'kitten-idle', 'explorer-idle'],
  });

  useEffect(() => {
    service.bootstrap().then(setBoot);
    return () => {
      service.audio.stopAll();
    };
  }, [service]);

  const handleWordTrigger = useCallback(
    async (wordEn: string, sfx: 'meow' | 'pop' | 'drink' | 'happy') => {
      await service.audio.unlockByGesture();
      service.audio.speakEnglish(wordEn);
      const packVer = boot?.pack.activeVersion ?? 'v1';
      void service.audio.playSfx(`/packs/${packVer}/audio/sfx-${sfx}.mp3`, boot?.settings?.sfxVolume ?? 0.75);
    },
    [service, boot]
  );

  const handleTelemetry = useCallback((data: VisualPocTelemetry) => {
    setTelemetry(data);
  }, []);

  const avatarId = boot?.profile?.avatarId ?? 'kitten-sage';
  const reducedMotion = Boolean(boot?.settings?.reducedMotion);
  const score = telemetry.discovered.length;

  return (
    <main className="mx-auto max-w-6xl px-3 sm:px-5 py-4 flex flex-col gap-3">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-[#FCE6D8] via-[#FFF6E9] to-[#DDF0E4] px-4 py-3 border-2 border-[#4A3728]/15">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            data-testid="poc-home-link"
            onClick={() => service.audio.stopAll()}
            className="min-h-[44px] inline-flex items-center rounded-xl bg-white px-4 py-2 font-bold text-[#4A3728] border border-[#4A3728]/15 focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            Home
          </Link>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#4A3728]">
              Quarto Interativo · POC W01-A
            </h1>
            <p className="text-xs text-[#4A3728]/80" data-testid="poc-action-msg">
              {telemetry.lastActionPt}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
          <span
            data-testid="poc-word"
            className="rounded-full bg-[#FBE7B2] px-3.5 py-1.5 text-[#4A3728] border border-[#4A3728]/15"
          >
            en-US: {telemetry.lastWordEn}
          </span>
          <span
            data-testid="poc-fps"
            className={`rounded-full px-3.5 py-1.5 border border-[#4A3728]/15 ${
              telemetry.fps >= 30 ? 'bg-[#D5E9D4]' : 'bg-[#F6D6C8]'
            }`}
          >
            {telemetry.fps} FPS
          </span>
          <span
            data-testid="poc-score"
            className="rounded-full bg-[#D7EAF4] px-3.5 py-1.5 text-[#3C3433] border border-[#4A3728]/15"
          >
            {score}/10 critérios
          </span>
        </div>
      </header>

      <VisualPocStage
        avatarId={avatarId}
        reducedMotion={reducedMotion}
        onWordTrigger={handleWordTrigger}
        onTelemetry={handleTelemetry}
      />

      <section
        aria-label="Checklist W01-A"
        className="rounded-2xl bg-white/90 px-4 py-3 border border-[#4A3728]/15 flex flex-wrap gap-2 text-xs font-semibold"
      >
        {W01A_CRITERIA.map(([key, label]) => {
          const ok = telemetry.discovered.includes(key);
          return (
            <span
              key={key}
              className={`rounded-full px-3 py-1 border ${
                ok
                  ? 'bg-[#D5E9D4] border-[#4A3728]/20 text-[#3C3433]'
                  : 'bg-[#FFF8EE] border-[#4A3728]/10 text-[#4A3728]/60'
              }`}
            >
              {ok ? '✓' : '○'} {label}
            </span>
          );
        })}
      </section>
    </main>
  );
}
