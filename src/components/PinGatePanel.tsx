'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { AppApplicationService } from '@/application/appService';
import type { SettingsRecord } from '@/domain/types';

interface PinGatePanelProps {
  service: AppApplicationService;
  settings: SettingsRecord | null;
  onUnlocked: () => void;
  onProfileReset?: () => void;
}

export function PinGatePanel({ service, settings, onUnlocked, onProfileReset }: PinGatePanelProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        service.pinGate.lock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [service]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      const rem = service.pinGate.remainingCooldownSec();
      setCooldownSec(rem);
      if (rem === 0) setError(null);
    }, 500);
    return () => window.clearInterval(timer);
  }, [cooldownSec, service]);

  if (!settings) {
    return (
      <section className="rounded-2xl bg-white/90 p-6 border border-[#3C3433]/15 flex flex-col gap-3">
        <h2 className="text-xl font-bold">Nenhum perfil local cadastrado</h2>
        <p className="text-base">Crie um perfil ou restaure um backup na tela inicial.</p>
        <Link
          href="/"
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#895447] px-5 py-3 text-white font-semibold w-fit focus-visible:outline-3 focus-visible:outline-[#245B91]"
        >
          Ir para início
        </Link>
      </section>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await service.pinGate.attemptUnlock(pin, {
      pinHash: settings.pinHash,
      pinSalt: settings.pinSalt,
      pinParams: settings.pinParams,
    });
    if (res.ok) {
      setPin('');
      setError(null);
      onUnlocked();
    } else {
      setPin('');
      setError(res.reason);
      setCooldownSec(res.cooldownSec);
    }
  };

  return (
    <section className="mx-auto max-w-md rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-4 shadow-sm">
      <div>
        <h2 className="text-xl font-bold">Área dos Pais — PIN local</h2>
        <p className="text-sm text-[#3C3433]/80 mt-1">
          Barreira doméstica local (expira ao sair, após 5 min inativo ou ao ocultar o app).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label htmlFor="pin-input" className="text-sm font-semibold">
          Digite o PIN (4 a 8 dígitos)
        </label>
        <input
          id="pin-input"
          data-testid="pin-input"
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={8}
          value={pin}
          disabled={cooldownSec > 0}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          className="min-h-[48px] rounded-xl border-2 border-[#3C3433]/25 bg-[#FFF8EE] px-4 text-lg tracking-widest focus-visible:outline-3 focus-visible:outline-[#245B91]"
          placeholder="••••"
        />

        {error && (
          <p role="alert" data-testid="pin-error" className="rounded-xl bg-[#F6D6C8] px-3 py-2 text-sm font-semibold">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            data-testid="pin-submit"
            disabled={cooldownSec > 0 || pin.length < 4}
            className="min-h-[48px] flex-1 rounded-xl bg-[#895447] px-5 py-3 text-white font-bold disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            {cooldownSec > 0 ? `Aguarde ${cooldownSec}s` : 'Entrar'}
          </button>
          <Link
            href="/"
            className="min-h-[48px] inline-flex items-center justify-center rounded-xl bg-[#D7EAF4] px-4 py-3 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
          >
            Voltar
          </Link>
        </div>
      </form>

      <div className="border-t border-[#3C3433]/10 pt-3">
        {!showResetConfirm ? (
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="min-h-[44px] text-sm underline text-[#895447] font-medium"
          >
            Esqueci o PIN (opções de recuperação)
          </button>
        ) : (
          <div className="rounded-xl bg-[#F6D6C8]/60 p-3 flex flex-col gap-2 text-sm">
            <p className="font-semibold">
              Atenção: redefinir sem backup apaga todo o progresso local do perfil.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                data-testid="pin-forgot-reset"
                onClick={async () => {
                  await service.deleteProfile(true, true);
                  onProfileReset?.();
                }}
                className="min-h-[44px] rounded-lg bg-[#895447] px-3 py-2 text-white font-semibold"
              >
                Apagar perfil e recomeçar
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="min-h-[44px] rounded-lg bg-white px-3 py-2 font-semibold"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
