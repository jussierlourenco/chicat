'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AppApplicationService, type AppBootState } from '@/application/appService';
import { PinGatePanel } from '@/components/PinGatePanel';
import type { BackupPreview } from '@/domain/types';

export default function ParentsBackupPage() {
  const [service, setService] = useState<AppApplicationService | null>(null);
  const [boot, setBoot] = useState<AppBootState | null>(null);
  const [unlocked, setUnlocked] = useState(false);

  const [exportedText, setExportedText] = useState<string>('');
  const [importText, setImportText] = useState<string>('');
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [newPinForCleanRestore, setNewPinForCleanRestore] = useState('');
  const [confirmDeleteStep, setConfirmDeleteStep] = useState<0 | 1>(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const reload = useCallback(async (svcOverride?: AppApplicationService) => {
    const svc = svcOverride ?? service;
    if (!svc) return;
    const snap = await svc.bootstrap();
    setBoot(snap);
    setUnlocked(svc.pinGate.isUnlocked());
  }, [service]);

  useEffect(() => {
    const svc = new AppApplicationService();
    svc.bootstrap().then((snap) => {
      setService(svc);
      setBoot(snap);
      setUnlocked(svc.pinGate.isUnlocked());
    });
  }, []);

  if (!boot || !service) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p className="font-semibold">Carregando backup...</p>
      </main>
    );
  }

  // If a profile exists, require PIN gate; if clean device (no profile), allow restore directly with new PIN
  if (boot.profile && !unlocked) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <PinGatePanel
          service={service}
          settings={boot.settings}
          onUnlocked={() => {
            service.pinGate.touchActivity();
            setUnlocked(true);
          }}
          onProfileReset={() => reload()}
        />
      </main>
    );
  }

  const handleExport = async () => {
    service.pinGate.touchActivity();
    const json = await service.exportBackupJson();
    setExportedText(json);
    setStatusMsg('Backup JSON gerado com checksum SHA-256 (sem PIN/hash).');

    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `little-english-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setPreview({ valid: false, error: 'Arquivo excede 10 MB.' });
      return;
    }
    const text = await file.text();
    setImportText(text);
    const prev = await service.previewBackup(text);
    setPreview(prev);
  };

  const handlePreviewText = async () => {
    const prev = await service.previewBackup(importText);
    setPreview(prev);
  };

  const handleConfirmImport = async () => {
    service.pinGate.touchActivity();
    const res = await service.importBackup(importText, true, newPinForCleanRestore || undefined);
    if (res.ok) {
      setStatusMsg('Backup restaurado atomicamente sem perda.');
      setPreview(null);
      setImportText('');
      setNewPinForCleanRestore('');
      await reload();
    } else {
      setStatusMsg(`Importação rejeitada: ${res.error}`);
    }
  };

  const handleDoubleDelete = async () => {
    if (confirmDeleteStep === 0) {
      setConfirmDeleteStep(1);
      return;
    }
    await service.deleteProfile(true, true);
    setConfirmDeleteStep(0);
    setStatusMsg('Perfil local apagado. Backups externos permanecem intactos até exclusão manual.');
    await reload();
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#D7EAF4] px-5 py-4">
        <h1 className="text-2xl font-bold">Backup e Exclusão de Perfil</h1>
        <Link
          href={boot.profile ? '/parents/' : '/'}
          className="min-h-[48px] inline-flex items-center rounded-xl bg-white px-4 py-2 font-bold"
        >
          Voltar
        </Link>
      </header>

      {statusMsg && (
        <div role="status" data-testid="backup-status" className="rounded-xl bg-[#D5E9D4] px-4 py-3 font-semibold">
          {statusMsg}
        </div>
      )}

      {boot.profile && (
        <section className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-3">
          <h2 className="text-xl font-bold">Exportar Backup</h2>
          <p className="text-sm text-[#3C3433]/80">
            Inclui perfil, configurações (sem PIN), sessões, runs, tentativas, domínio, conclusões e prêmios com SHA-256.
          </p>
          <button
            type="button"
            data-testid="btn-export-backup"
            onClick={handleExport}
            className="min-h-[48px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold w-fit"
          >
            Exportar JSON agora
          </button>
          {exportedText && (
            <textarea
              readOnly
              data-testid="exported-json-preview"
              value={exportedText}
              rows={5}
              className="w-full rounded-xl border border-[#3C3433]/20 bg-[#FFF8EE] p-3 font-mono text-xs"
            />
          )}
        </section>
      )}

      <section className="rounded-2xl bg-white/95 p-6 border border-[#3C3433]/15 flex flex-col gap-3">
        <h2 className="text-xl font-bold">Importar / Restaurar Backup (máx. 10 MB)</h2>
        <input
          type="file"
          accept="application/json,.json"
          data-testid="backup-file-input"
          onChange={handleFileChange}
          className="min-h-[44px]"
        />
        <textarea
          data-testid="backup-json-input"
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder="Ou cole o JSON de backup para validar..."
          rows={4}
          className="w-full rounded-xl border border-[#3C3433]/25 bg-[#FFF8EE] p-3 font-mono text-xs"
        />
        <button
          type="button"
          data-testid="btn-preview-backup"
          onClick={handlePreviewText}
          className="min-h-[48px] rounded-xl bg-[#D7EAF4] px-5 py-3 font-semibold w-fit"
        >
          Validar e pré-visualizar
        </button>

        {preview && (
          <div
            data-testid="backup-preview-box"
            className={`rounded-xl p-4 text-sm ${preview.valid ? 'bg-[#D5E9D4]' : 'bg-[#F6D6C8]'}`}
          >
            {preview.valid ? (
              <div className="flex flex-col gap-2">
                <p className="font-bold">Backup íntegro e válido!</p>
                <p>
                  Nível: {preview.level} · Runs: {preview.counts?.runs} · Tentativas: {preview.counts?.attempts} · Recompensas:{' '}
                  {preview.counts?.rewards}
                </p>
                {!boot.profile && (
                  <label className="flex flex-col gap-1 font-semibold">
                    Novo PIN local (4 a 8 dígitos) para este dispositivo:
                    <input
                      type="password"
                      inputMode="numeric"
                      data-testid="restore-new-pin"
                      maxLength={8}
                      value={newPinForCleanRestore}
                      onChange={(e) => setNewPinForCleanRestore(e.target.value.replace(/\D/g, ''))}
                      className="min-h-[44px] rounded-lg border border-[#3C3433]/25 bg-white px-3 w-48"
                    />
                  </label>
                )}
                <button
                  type="button"
                  data-testid="btn-confirm-import"
                  onClick={handleConfirmImport}
                  className="min-h-[48px] rounded-xl bg-[#895447] px-5 py-2.5 text-white font-bold w-fit"
                >
                  Confirmar restauração
                </button>
              </div>
            ) : (
              <p className="font-semibold">Arquivo inválido: {preview.error}</p>
            )}
          </div>
        )}
      </section>

      {boot.profile && (
        <section className="rounded-2xl bg-[#F6D6C8]/50 p-6 border border-[#895447]/30 flex flex-col gap-3">
          <h2 className="text-xl font-bold">Excluir Perfil Local</h2>
          <p className="text-sm">
            Remove os dados locais do perfil neste navegador. Backups salvos fora do aplicativo não são apagados automaticamente.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              data-testid="btn-delete-profile"
              onClick={handleDoubleDelete}
              className="min-h-[48px] rounded-xl bg-[#895447] px-5 py-3 text-white font-bold"
            >
              {confirmDeleteStep === 0 ? 'Excluir perfil local' : 'Confirmar exclusão definitiva'}
            </button>
            {confirmDeleteStep === 1 && (
              <button
                type="button"
                data-testid="btn-cancel-delete"
                onClick={() => setConfirmDeleteStep(0)}
                className="min-h-[48px] rounded-xl bg-white px-5 py-3 font-semibold"
              >
                Cancelar exclusão
              </button>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
