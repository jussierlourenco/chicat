'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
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
      <main className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-lg font-semibold">Preparando a casinha...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-5 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-gradient-to-r from-[#FCE6D8] via-[#FFF6E9] to-[#DDF0E4] px-5 py-4 border-2 border-[#4A3728]/15 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4A3728]">
            Little English Adventure
          </h1>
          <p className="text-sm font-medium text-[#4A3728]/75">
            Uma pequena aventura todos os dias · Offline & sem rastreadores
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm font-bold">
          <span
            data-testid="network-status"
            className={`rounded-full px-3.5 py-1.5 border border-[#4A3728]/10 ${
              isOnline ? 'bg-[#D5E9D4]' : 'bg-[#F6D6C8]'
            }`}
          >
            {isOnline ? 'Online' : 'Offline'}
          </span>
          <span
            data-testid="pack-status"
            className={`rounded-full px-3.5 py-1.5 border border-[#4A3728]/10 ${
              boot.pack.ready ? 'bg-[#D5E9D4]' : 'bg-[#EBC56D]'
            }`}
          >
            {boot.pack.ready
              ? `Offline Ready (${boot.pack.activeVersion})`
              : `Conteúdo incompleto (${boot.pack.state})`}
          </span>
        </div>
      </header>

      {statusMessage && (
        <div
          role="status"
          data-testid="home-status"
          className="rounded-2xl bg-[#F6D6C8]/80 px-4 py-3 font-semibold border border-[#4A3728]/15"
        >
          {statusMessage}
        </div>
      )}

      {!boot.profile ? (
        <section className="rounded-3xl bg-white/95 p-5 sm:p-6 border-2 border-[#4A3728]/15 flex flex-col gap-5 shadow-md">
          <div className="overflow-hidden rounded-2xl border-2 border-[#4A3728]/15">
            <Image
              src="/art/home-hero.png"
              alt="Gatinha e exploradora em uma casinha acolhedora"
              width={1200}
              height={675}
              className="w-full h-48 sm:h-64 object-cover"
              priority
            />
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#4A3728]">
              Bem-vinda à Aventura! (Configuração inicial)
            </h2>
            <p className="text-sm text-[#4A3728]/80 mt-1">
              O progresso fica salvo apenas neste iPad. Escolha a roupa da exploradora e um PIN adulto para proteger os ajustes.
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
                className="min-h-[48px] rounded-xl border-2 border-[#4A3728]/20 bg-[#FFF8EE] px-3 focus-visible:outline-3 focus-visible:outline-[#245B91]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="avatar" className="text-sm font-semibold">
                Visual da exploradora &amp; gatinha
              </label>
              <select
                id="avatar"
                data-testid="onboarding-avatar"
                value={avatarId}
                onChange={(e) => setAvatarId(e.target.value)}
                className="min-h-[48px] rounded-xl border-2 border-[#4A3728]/20 bg-[#FFF8EE] px-3 focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                <option value="kitten-sage">Vestido sálvia &amp; gatinha creme</option>
                <option value="explorer-sky">Vestido céu azul &amp; gatinha creme</option>
                <option value="star-peach">Vestido pêssego &amp; gatinha creme</option>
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
                className="min-h-[48px] rounded-xl border-2 border-[#4A3728]/20 bg-[#FFF8EE] px-3 focus-visible:outline-3 focus-visible:outline-[#245B91]"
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
                className="min-h-[48px] rounded-xl border-2 border-[#4A3728]/20 bg-[#FFF8EE] px-3 tracking-widest focus-visible:outline-3 focus-visible:outline-[#245B91]"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                data-testid="onboarding-submit"
                disabled={busy || pin.length < 4}
                className="min-h-[52px] rounded-2xl bg-[#D97757] px-7 py-3 text-white font-bold shadow-sm disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                Começar Aventura!
              </button>
              <Link
                href="/parents/backup/"
                data-testid="onboarding-restore-link"
                className="min-h-[52px] inline-flex items-center rounded-2xl bg-[#D7EAF4] px-5 py-3 text-[#3C3433] font-semibold focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                Restaurar de backup JSON
              </Link>
            </div>
          </form>
        </section>
      ) : (
        <div className="flex flex-col gap-5">
          <section className="rounded-3xl bg-white/95 p-4 sm:p-5 border-2 border-[#4A3728]/15 shadow-md flex flex-col gap-4">
            <div className="relative overflow-hidden rounded-2xl border-2 border-[#4A3728]/15">
              <Image
                src="/art/home-hero.png"
                alt="Cenário acolhedor da casinha com gatinha e exploradora"
                width={1200}
                height={675}
                className="w-full h-56 sm:h-72 object-cover"
                priority
              />
              <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FFFDF8]/92 px-4 py-3 border border-[#4A3728]/15">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#4A3728]">
                    Olá{boot.profile.nickname ? `, ${boot.profile.nickname}` : ''}!
                  </h2>
                  <p className="text-sm font-medium text-[#4A3728]/80">
                    {boot.activeRun
                      ? `Missão em andamento: ${boot.activeRun.missionId} (passo ${boot.activeRun.stepIndex}/3)`
                      : 'A gatinha está esperando você na casinha!'}
                  </p>
                </div>
                <span className="rounded-full bg-[#FBE7B2] px-3.5 py-1.5 text-sm font-bold text-[#4A3728]">
                  ★ Nível {boot.profile.level}
                </span>
              </div>
            </div>

            {!boot.pack.ready && (
              <div
                data-testid="pack-recovery-banner"
                className="rounded-2xl bg-[#EBC56D]/45 p-4 border-2 border-[#895447]/30 flex flex-col gap-3"
              >
                <p className="font-bold text-[#4A3728]">
                  Baixe o pacote da casinha no Wi-Fi para jogar offline: {boot.pack.reason}
                </p>
                <label className="flex items-center gap-2 text-sm font-semibold min-h-[44px]">
                  <input
                    type="checkbox"
                    data-testid="wifi-confirm-checkbox"
                    checked={wifiConfirmed}
                    onChange={(e) => setWifiConfirmed(e.target.checked)}
                    className="h-5 w-5"
                  />
                  Estou no Wi-Fi para baixar os cenários e áudios (~5 MB).
                </label>
                <button
                  type="button"
                  data-testid="btn-download-v1"
                  disabled={!wifiConfirmed || busy}
                  onClick={handleDownloadPack}
                  className="min-h-[50px] rounded-2xl bg-[#D97757] px-6 py-3 text-white font-bold w-fit disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-[#245B91]"
                >
                  Baixar pacote v1 com verificação
                </button>
              </div>
            )}

            <nav className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Menu principal">
              <a href="/adventure/" data-testid="nav-city"
                className="min-h-[64px] inline-flex items-center justify-center rounded-2xl bg-[#EBC56D] px-5 py-4 text-[#4A3728] text-lg font-extrabold shadow-sm">
                🚂 Cidade debaixo do sofá
              </a>
              <Link
                href="/play/"
                data-testid="nav-play"
                className="min-h-[64px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D97757] hover:bg-[#c86647] px-5 py-4 text-white text-lg font-extrabold shadow-sm focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                <span aria-hidden="true">▶</span>
                <span>{boot.activeRun ? 'Continuar missão da casa' : 'Casa e jardim'}</span>
              </Link>
              <Link
                href="/poc-visual/"
                data-testid="nav-poc-visual"
                className="min-h-[64px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FBE7B2] hover:bg-[#f5dc99] px-5 py-4 text-[#4A3728] text-lg font-extrabold shadow-sm border border-[#4A3728]/15 focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                <span aria-hidden="true">★</span>
                <span>Quarto Vivo (W01-A)</span>
              </Link>
              <Link
                href="/collection/"
                data-testid="nav-collection"
                className="min-h-[64px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D5E9D4] hover:bg-[#c3dfc2] px-5 py-4 text-[#3C3433] text-lg font-extrabold shadow-sm focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                <span aria-hidden="true">♡</span>
                <span>Meu Cantinho &amp; Álbum</span>
              </Link>
              <Link
                href="/parents/"
                data-testid="nav-parents"
                className="min-h-[64px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D7EAF4] hover:bg-[#c4e0ef] px-5 py-4 text-[#3C3433] text-lg font-bold shadow-sm focus-visible:outline-3 focus-visible:outline-[#245B91]"
              >
                <span aria-hidden="true">⚙</span>
                <span>Pais (PIN)</span>
              </Link>
            </nav>
          </section>

          <footer className="rounded-2xl bg-[#FFFDF8]/80 px-4 py-3 border border-[#4A3728]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A3728]/75">
            <span>
              Armazenamento persistente:{' '}
              <strong data-testid="persistent-status">{String(boot.persistentStorage ?? 'n/a')}</strong>
            </span>
            <span>
              Tempo ativo na sessão:{' '}
              <strong data-testid="session-active-ms">{boot.activeSession?.activeMs ?? 0} ms</strong>
            </span>
            <span>Exporte backups periodicamente em Pais → Backup.</span>
          </footer>
        </div>
      )}
    </main>
  );
}
