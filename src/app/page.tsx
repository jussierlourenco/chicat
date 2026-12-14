'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { AppApplicationService, type AppBootState } from '@/application/appService';
import type { LearnerLevel } from '@/domain/types';

function subscribeOnline(cb: () => void): () => void {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

export default function HomePage() {
  const serviceRef = useRef<AppApplicationService | null>(null);
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );
  const [boot, setBoot] = useState<AppBootState | null>(null);
  const [nickname, setNickname] = useState('');
  const [avatarId, setAvatarId] = useState('kitten-sage');
  const [level, setLevel] = useState<LearnerLevel>('intro');
  const [pin, setPin] = useState('');
  const [wifiConfirmed, setWifiConfirmed] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refreshBoot = useCallback(async () => {
    const svc = serviceRef.current;
    if (!svc) return;
    const next = await svc.bootstrap();
    setBoot(next);
  }, []);

  useEffect(() => {
    const svc = new AppApplicationService();
    serviceRef.current = svc;
    svc.pinGate.lock();
    svc.bootstrap().then(setBoot);
  }, []);

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    const svc = serviceRef.current;
    if (!svc) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const next = await svc.completeOnboarding({
        nickname,
        avatarId,
        level,
        pin,
      });
      setBoot(next);
      setPin('');
      setStatusMessage('Perfil local criado com sucesso.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Erro ao criar perfil.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPack = async () => {
    const svc = serviceRef.current;
    if (!svc || !wifiConfirmed) return;
    setBusy(true);
    setStatusMessage('Baixando pacote v1 e verificando integridade SHA-256...');
    try {
      const packRes = await svc.downloadPack('v1', { activateImmediately: true });
      await refreshBoot();
      setStatusMessage(
        packRes.ready
          ? `Pacote ${packRes.activeVersion} íntegro (${packRes.verifiedAssets}/${packRes.totalAssets} assets).`
          : packRes.reason ?? 'Falha ao baixar pacote.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (!boot) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p className="text-lg font-semibold">Carregando dados locais...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#D7EAF4] px-5 py-4 border border-[#3C3433]/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Little English Adventure</h1>
          <p className="text-sm text-[#3C3433]/80">
            Mascote provisório original · Local-first · Sem rastreadores
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm font-semibold">
          <span
            data-testid="network-status"
            className={`rounded-full px-3 py-1.5 ${isOnline ? 'bg-[#D5E9D4]' : 'bg-[#F6D6C8]'}`}
          >
            {isOnline ? 'Online' : 'Offline'}
          </span>
          <span
            data-testid="pack-status"
            className={`rounded-full px-3 py-1.5 ${boot.pack.ready ? 'bg-[#D5E9D4]' : 'bg-[#EBC56D]'}`}
          >
            {boot.pack.ready
              ? `Offline Ready (${boot.pack.activeVersion})`
              : `Conteúdo incompleto (${boot.pack.state})`}
          </span>
        </div>
      </header>

      {statusMessage && (
        <div role="status" data-testid="home-status" className="rounded-xl bg-[#F6D6C8]/70 px-4 py-3 font-medium">
          {statusMessage}
        </div>
      )}

      {!boot.profile ? (
        <section className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-4 shadow-sm">
          <div>
            <h2 className="text-xl font-bold">Configuração inicial do responsável</h2>
            <p className="text-sm text-[#3C3433]/80 mt-1">
              Nenhum dado pessoal real é exigido. O progresso fica salvo apenas neste iPad/navegador.
            </p>
          </div>

          <form onSubmit={handleOnboarding} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="nickname" className="text-sm font-semibold">
                Apelido da criança (opcional, máx. 24 caracteres)
              </label>
              <input
                id="nickname"
                data-testid="onboarding-nickname"
                maxLength={24}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Ex.: Pequena Exploradora"
                className="min-h-[48px] rounded-xl border border-[#3C3433]/25 bg-[#FFF8EE] px-3 focus-visible:outline-3 focus-visible:outline-[#245B91]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="avatar" className="text-sm font-semibold">
                Avatar da aventura
              </label>
              <select
                id="avatar"
                data-testid="onboarding-avatar"
                value={avatarId}
                onChange={(e) => setAvatarId(e.target.value)}
                className="min-h-[48px] rounded-xl border border-[#3C3433]/25 bg-[#FFF8EE] px-3 focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                <option value="kitten-sage">Gatinha creme (lenço sálvia)</option>
                <option value="explorer-sky">Explorador(a) céu</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="level" className="text-sm font-semibold">
                Nível inicial sugerido
              </label>
              <select
                id="level"
                data-testid="onboarding-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as LearnerLevel)}
                className="min-h-[48px] rounded-xl border border-[#3C3433]/25 bg-[#FFF8EE] px-3 focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                <option value="intro">Intro (2 opções e demonstração)</option>
                <option value="basic">Básico (3 opções)</option>
                <option value="advanced">Avançado (4 opções)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="pin" className="text-sm font-semibold">
                PIN dos pais (4 a 8 dígitos)
              </label>
              <input
                id="pin"
                data-testid="onboarding-pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                required
                minLength={4}
                maxLength={8}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="min-h-[48px] rounded-xl border border-[#3C3433]/25 bg-[#FFF8EE] px-3 tracking-widest focus-visible:outline-3 focus-visible:outline-[#245B91]"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                data-testid="onboarding-submit"
                disabled={busy || pin.length < 4}
                className="min-h-[48px] rounded-xl bg-[#895447] px-6 py-3 text-white font-bold disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                Criar perfil local
              </button>
              <Link
                href="/parents/backup/"
                data-testid="onboarding-restore-link"
                className="min-h-[48px] inline-flex items-center rounded-xl bg-[#D7EAF4] px-5 py-3 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                Restaurar de backup JSON
              </Link>
            </div>
          </form>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <section className="md:col-span-7 rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-4 shadow-sm">
            <h2 className="text-2xl font-bold">
              Olá{boot.profile.nickname ? `, ${boot.profile.nickname}` : ''}!
            </h2>
            <p className="text-base text-[#3C3433]/85">
              Nível atual: <strong>{boot.profile.level}</strong> ·{' '}
              {boot.activeRun
                ? `Missão em andamento: ${boot.activeRun.missionId} (passo ${boot.activeRun.stepIndex}/3)`
                : 'Pronta para uma nova aventura.'}
            </p>

            {!boot.pack.ready && (
              <div
                data-testid="pack-recovery-banner"
                className="rounded-xl bg-[#EBC56D]/40 p-4 border border-[#895447]/30 flex flex-col gap-3"
              >
                <p className="font-semibold">
                  Pacote offline indisponível ou incompleto: {boot.pack.reason}
                </p>
                <label className="flex items-center gap-2 text-sm font-medium min-h-[44px]">
                  <input
                    type="checkbox"
                    data-testid="wifi-confirm-checkbox"
                    checked={wifiConfirmed}
                    onChange={(e) => setWifiConfirmed(e.target.checked)}
                    className="h-5 w-5"
                  />
                  Confirmo que estou em Wi-Fi para baixar o pacote (~0,03 MB sintético).
                </label>
                <button
                  type="button"
                  data-testid="btn-download-v1"
                  disabled={!wifiConfirmed || busy}
                  onClick={handleDownloadPack}
                  className="min-h-[48px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold w-fit disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-[#245B91]"
                >
                  Baixar pacote v1 com verificação
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/play/"
                data-testid="nav-play"
                className="min-h-[56px] inline-flex items-center rounded-2xl bg-[#895447] px-7 py-3 text-white text-lg font-bold focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                {boot.activeRun ? 'Continuar Aventura' : 'Jogar (Shell W02)'}
              </Link>
              <Link
                href="/collection/"
                data-testid="nav-collection"
                className="min-h-[56px] inline-flex items-center rounded-2xl bg-[#D5E9D4] px-6 py-3 text-[#3C3433] text-lg font-bold focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                Coleção
              </Link>
              <Link
                href="/parents/"
                data-testid="nav-parents"
                className="min-h-[56px] inline-flex items-center rounded-2xl bg-[#D7EAF4] px-5 py-3 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                Pais (PIN)
              </Link>
            </div>
          </section>

          <aside className="md:col-span-5 rounded-2xl bg-[#D5E9D4]/45 p-5 border border-[#3C3433]/10 flex flex-col gap-2 text-sm">
            <h3 className="text-lg font-bold">Estado do Dispositivo</h3>
            <p>
              <strong>Persistent Storage:</strong>{' '}
              <span data-testid="persistent-status">{String(boot.persistentStorage ?? 'n/a')}</span>
            </p>
            <p>
              <strong>Aviso de armazenamento:</strong> o navegador pode limpar dados locais após longo desuso; exporte backups regularmente na área dos pais.
            </p>
            <p>
              <strong>Tempo ativo na sessão:</strong>{' '}
              <span data-testid="session-active-ms">{boot.activeSession?.activeMs ?? 0} ms</span>
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}
