import { expect, test, type Page } from '@playwright/test';

const ORIGIN = 'http://127.0.0.1:4174';

async function unlockWithPin(page: Page, pin: string) {
  const pinInput = page.getByTestId('pin-input');
  await expect(pinInput).toBeVisible();
  await pinInput.fill(pin);
  await page.getByTestId('pin-submit').click();
}

async function completeOnboarding(page: Page, nickname: string, pin: string) {
  await page.goto('/');
  await expect(page.getByTestId('onboarding-nickname')).toBeVisible();
  await page.getByTestId('onboarding-nickname').fill(nickname);
  await page.getByTestId('onboarding-pin').fill(pin);
  await page.getByTestId('onboarding-submit').click();
  await expect(page.getByTestId('nav-play')).toBeVisible();
}

async function downloadV1Pack(page: Page) {
  await expect(page.getByTestId('pack-recovery-banner')).toBeVisible();
  await page.getByTestId('wifi-confirm-checkbox').check();
  await page.getByTestId('btn-download-v1').click();
  await expect(page.getByTestId('pack-status')).toContainText('Offline Ready (v1)');
}

test.describe('W02 Shell E2E', () => {
  test('1) Onboarding, PIN Gate & T-SEC03 same-origin network interception and settings persistence', async ({
    page,
  }) => {
    const requestedUrls: string[] = [];
    page.on('request', (req) => {
      requestedUrls.push(req.url());
      expect(new URL(req.url()).origin).toBe(ORIGIN);
    });

    await completeOnboarding(page, 'Luna', '2468');

    // Direct navigation to /parents/settings/ must block behind PIN gate
    await page.goto('/parents/settings/');
    await expect(page.getByTestId('pin-input')).toBeVisible();
    await expect(page.getByTestId('cfg-level')).toHaveCount(0);
    await unlockWithPin(page, '2468');
    await expect(page.getByTestId('cfg-level')).toBeVisible();

    // Direct navigation to /parents/backup/ must also block behind PIN gate
    await page.goto('/parents/backup/');
    await expect(page.getByTestId('pin-input')).toBeVisible();
    await expect(page.getByTestId('btn-export-backup')).toHaveCount(0);
    await unlockWithPin(page, '2468');
    await expect(page.getByTestId('btn-export-backup')).toBeVisible();

    // Return to /parents/settings/, unlock, update settings, and verify persistence across reload
    await page.goto('/parents/settings/');
    await unlockWithPin(page, '2468');
    await page.getByTestId('cfg-level').selectOption('basic');
    await page.getByTestId('cfg-reduced-motion').check();
    await page.getByTestId('cfg-save').click();
    await expect(page.getByTestId('settings-saved')).toBeVisible();

    await page.reload();
    await unlockWithPin(page, '2468');
    await expect(page.getByTestId('cfg-level')).toHaveValue('basic');
    await expect(page.getByTestId('cfg-reduced-motion')).toBeChecked();

    expect(requestedUrls.length).toBeGreaterThan(0);
    for (const url of requestedUrls) {
      expect(new URL(url).origin).toBe(ORIGIN);
    }
  });

  test('2) T-DATA01 + T-DATA02 + T-SEC02: checkpoint recovery, reward, backup export/validation, delete & restore', async ({
    page,
  }) => {
    await completeOnboarding(page, 'Leo', '2468');
    await downloadV1Pack(page);

    // Start run on /play/ and advance 1 step
    await page.getByTestId('nav-play').click();
    await expect(page).toHaveURL(/\/play\/?$/);
    await page.getByTestId('btn-start-run').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 0/3');

    await page.getByTestId('play-opt-water').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');

    // Reload /play/ and verify checkpoint restored at Passo 1/3
    await page.reload();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');

    // Finish remaining steps
    await page.getByTestId('play-opt-bowl').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 2/3');
    await page.getByTestId('play-opt-table').click();
    await expect(page.getByTestId('play-status')).toContainText('Missão concluída! Recompensa única registrada: sticker-M09.');
    await expect(page.getByTestId('btn-start-run')).toBeVisible();

    // Verify sticker-M09 in /collection/
    await page.goto('/collection/');
    await expect(page.getByText('sticker-M09')).toBeVisible();

    // Export backup on /parents/backup/ and verify no PIN secrets are leaked
    await page.goto('/parents/backup/');
    await unlockWithPin(page, '2468');
    await page.getByTestId('btn-export-backup').click();

    const exportPreview = page.getByTestId('exported-json-preview');
    await expect(exportPreview).toBeVisible();
    const exportedJson = await exportPreview.inputValue();
    expect(exportedJson).not.toContain('pinHash');
    expect(exportedJson).not.toContain('pinSalt');

    // T-SEC02: invalid/malicious JSON preview rejection
    await page.getByTestId('backup-json-input').fill('{"malicious":true,"checksum":"deadbeef"}');
    await page.getByTestId('btn-preview-backup').click();
    await expect(page.getByTestId('backup-preview-box')).toContainText('Arquivo inválido');

    // Cancel delete preserves profile
    await page.getByTestId('btn-delete-profile').click();
    await expect(page.getByTestId('btn-cancel-delete')).toBeVisible();
    await page.getByTestId('btn-cancel-delete').click();
    await expect(page.getByTestId('btn-cancel-delete')).toHaveCount(0);
    await expect(page.getByTestId('btn-export-backup')).toBeVisible();

    // Double-confirmed delete wipes profile back to onboarding
    await page.getByTestId('btn-delete-profile').click();
    await page.getByTestId('btn-delete-profile').click();
    await expect(page.getByTestId('backup-status')).toContainText('Perfil local apagado');

    await page.goto('/');
    await expect(page.getByTestId('onboarding-pin')).toBeVisible();

    // Restore from exported JSON on /parents/backup/ with new PIN '1357'
    await page.getByTestId('onboarding-restore-link').click();
    await expect(page).toHaveURL(/\/parents\/backup\/?$/);
    await page.getByTestId('backup-json-input').fill(exportedJson);
    await page.getByTestId('btn-preview-backup').click();
    await expect(page.getByTestId('backup-preview-box')).toContainText('Backup íntegro e válido!');

    await page.getByTestId('restore-new-pin').fill('1357');
    await page.getByTestId('btn-confirm-import').click();
    await unlockWithPin(page, '1357');
    await expect(page.getByTestId('backup-status')).toContainText('Backup restaurado atomicamente');

    // Verify restored sticker-M09 on /collection/
    await page.goto('/collection/');
    await expect(page.getByText('sticker-M09')).toBeVisible();
  });

  test('3) T-OFF02 / T-OFF03 / T-UPD01: cache recovery and staged v2 boundary update without interrupting active run', async ({
    page,
  }) => {
    await completeOnboarding(page, 'Mia', '2468');
    await downloadV1Pack(page);

    // T-OFF03: remove ready CacheStorage and verify recovery flow
    const deleted = await page.evaluate(async () => {
      return caches.delete('lea-pack-ready-v1');
    });
    expect(deleted).toBe(true);

    await page.reload();
    await expect(page.getByTestId('pack-status')).toContainText('Conteúdo incompleto');
    await expect(page.getByTestId('pack-recovery-banner')).toBeVisible();

    await downloadV1Pack(page);

    // T-UPD01: start run, advance to Passo 1/3, pause
    await page.goto('/play/');
    await page.getByTestId('btn-start-run').click();
    await page.getByTestId('play-opt-water').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');

    await page.getByTestId('btn-pause-run').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Status: paused');

    // Stage v2 in /parents/ without interrupting active v1
    await page.goto('/parents/');
    await unlockWithPin(page, '2468');
    await page.getByTestId('parents-wifi-checkbox').check();
    await page.getByTestId('parents-stage-v2').click();

    await expect(page.getByTestId('parents-active-pack')).toHaveText('v1');
    await expect(page.getByTestId('parents-staged-pack')).toHaveText('v2');

    // Return to /play/: staged banner appears, paused Passo 1/3 preserved
    await page.goto('/play/');
    await expect(page.getByTestId('staged-update-banner')).toBeVisible();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');
    await expect(page.getByTestId('play-run-state')).toContainText('Status: paused');
    await expect(page.getByTestId('play-active-pack')).toHaveText('Pack ativo: v1');

    // Resume and complete run, then activate staged v2 at mission boundary
    await page.getByTestId('btn-pause-run').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Status: active');

    await page.getByTestId('play-opt-bowl').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 2/3');
    await page.getByTestId('play-opt-table').click();
    await expect(page.getByTestId('play-status')).toContainText('Missão concluída! Recompensa única registrada: sticker-M09.');
    await expect(page.getByTestId('btn-start-run')).toBeVisible();

    await page.getByTestId('btn-activate-staged').click();
    await expect(page.getByTestId('play-active-pack')).toHaveText('Pack ativo: v2');
    await expect(page.getByTestId('staged-update-banner')).toHaveCount(0);
  });
});
