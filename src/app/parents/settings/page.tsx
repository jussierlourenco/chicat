'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService, type AppBootState } from '@/application/appService';
import { PinGatePanel } from '@/components/PinGatePanel';
import type { LearnerLevel, SupportLanguage } from '@/domain/types';

export default function ParentsSettingsPage() {
  const [service, setService] = useState<AppApplicationService | null>(null);
  const [boot, setBoot] = useState<AppBootState | null>(null);
  const [unlocked, setUnlocked] = useState(false);

  const [level, setLevel] = useState<LearnerLevel>('intro');
  const [support, setSupport] = useState<SupportLanguage>('auto');
  const [sessionMinutes, setSessionMinutes] = useState(20);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [voiceVolume, setVoiceVolume] = useState(0.9);
  const [musicVolume, setMusicVolume] = useState(0.4);
  const [sfxVolume, setSfxVolume] = useState(0.8);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const loadState = useCallback(async (svcOverride?: AppApplicationService) => {
    const svc = svcOverride ?? service;
    if (!svc) return;
    const snap = await svc.bootstrap();
    setBoot(snap);
    setUnlocked(svc.pinGate.isUnlocked());
    if (snap.profile && snap.settings) {
      setLevel(snap.profile.level);
      setSupport(snap.settings.support);
      setSessionMinutes(snap.settings.sessionMinutes);
      setReducedMotion(snap.settings.reducedMotion);
      setVoiceVolume(snap.settings.voiceVolume);
      setMusicVolume(snap.settings.musicVolume);
      setSfxVolume(snap.settings.sfxVolume);
    }
  }, [service]);

  useEffect(() => {
    const svc = new AppApplicationService();
    svc.bootstrap().then((snap) => {
      setService(svc);
      setBoot(snap);
      setUnlocked(svc.pinGate.isUnlocked());
      if (snap.profile && snap.settings) {
        setLevel(snap.profile.level);
        setSupport(snap.settings.support);
        setSessionMinutes(snap.settings.sessionMinutes);
        setReducedMotion(snap.settings.reducedMotion);
        setVoiceVolume(snap.settings.voiceVolume);
        setMusicVolume(snap.settings.musicVolume);
        setSfxVolume(snap.settings.sfxVolume);
      }
    });
  }, []);

  if (!boot || !service) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p className="font-semibold">Carregando configurações...</p>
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
          onProfileReset={() => loadState()}
        />
      </main>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boot.profile) return;
    service.pinGate.touchActivity();
    await service.repo.updateSettingsAndLevel({
      profileId: boot.profile.id,
      level,
      settingsPatch: {
        support,
        sessionMinutes,
        reducedMotion,
        voiceVolume,
        musicVolume,
        sfxVolume,
      },
    });
    setSavedMsg('Configurações salvas localmente (histórico preservado conforme BR-007).');
    await loadState();
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#D7EAF4] px-5 py-4">
        <h1 className="text-2xl font-bold">Configurações</h1>
        <div className="flex gap-2">
          <Link
            href="/parents/"
            className="min-h-[48px] inline-flex items-center rounded-xl bg-white px-4 py-2 font-bold"
          >
            Área dos Pais
          </Link>
        </div>
      </header>

      {savedMsg && (
        <div role="status" data-testid="settings-saved" className="rounded-xl bg-[#D5E9D4] px-4 py-3 font-semibold">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cfg-level" className="text-sm font-semibold">
            Nível da criança (alterar não apaga histórico)
          </label>
          <select
            id="cfg-level"
            data-testid="cfg-level"
            value={level}
            onChange={(e) => setLevel(e.target.value as LearnerLevel)}
            className="min-h-[48px] rounded-xl border border-[#3C3433]/25 bg-[#FFF8EE] px-3"
          >
            <option value="intro">Intro</option>
            <option value="basic">Básico</option>
            <option value="advanced">Avançado</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="cfg-support" className="text-sm font-semibold">
            Idioma de apoio (pistas)
          </label>
          <select
            id="cfg-support"
            data-testid="cfg-support"
            value={support}
            onChange={(e) => setSupport(e.target.value as SupportLanguage)}
            className="min-h-[48px] rounded-xl border border-[#3C3433]/25 bg-[#FFF8EE] px-3"
          >
            <option value="auto">Automático (PT gradual)</option>
            <option value="pt">Português sempre disponível</option>
            <option value="en">Somente Inglês</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="cfg-minutes" className="text-sm font-semibold">
            Duração sugerida da sessão (5 a 30 min): <strong>{sessionMinutes} min</strong>
          </label>
          <input
            id="cfg-minutes"
            data-testid="cfg-minutes"
            type="range"
            min={5}
            max={30}
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(Number(e.target.value))}
            className="min-h-[44px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Voz ({Math.round(voiceVolume * 100)}%)
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={voiceVolume}
              onChange={(e) => setVoiceVolume(Number(e.target.value))}
              className="min-h-[44px]"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Música ({Math.round(musicVolume * 100)}%)
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={musicVolume}
              onChange={(e) => setMusicVolume(Number(e.target.value))}
              className="min-h-[44px]"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Efeitos ({Math.round(sfxVolume * 100)}%)
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={sfxVolume}
              onChange={(e) => setSfxVolume(Number(e.target.value))}
              className="min-h-[44px]"
            />
          </label>
        </div>

        <label className="flex items-center gap-3 text-sm font-semibold min-h-[48px]">
          <input
            type="checkbox"
            data-testid="cfg-reduced-motion"
            checked={reducedMotion}
            onChange={(e) => setReducedMotion(e.target.checked)}
            className="h-5 w-5"
          />
          Reduzir movimento e animações
        </label>

        <button
          type="submit"
          data-testid="cfg-save"
          className="min-h-[48px] rounded-xl bg-[#895447] px-6 py-3 text-white font-bold w-fit focus-visible:outline-3 focus-visible:outline-[#245B91]"
        >
          Salvar configurações
        </button>
      </form>
    </main>
  );
}
