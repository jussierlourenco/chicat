import { expect, test, type Page } from '@playwright/test';

async function completeOnboardingAndDownloadV1(
  page: Page,
  nickname: string,
  level: 'intro' | 'basic' | 'advanced',
  pin: string
) {
  await page.goto('/');
  await expect(page.getByTestId('onboarding-nickname')).toBeVisible();
  await page.getByTestId('onboarding-nickname').fill(nickname);
  await page.getByTestId('onboarding-level').selectOption(level);
  await page.getByTestId('onboarding-pin').fill(pin);
  await page.getByTestId('onboarding-submit').click();
  await expect(page.getByTestId('nav-play')).toBeVisible();

  await expect(page.getByTestId('pack-recovery-banner')).toBeVisible();
  await page.getByTestId('wifi-confirm-checkbox').check();
  await page.getByTestId('btn-download-v1').click();
  await expect(page.getByTestId('pack-status')).toContainText('Offline Ready (v1)');
}

async function unlockWithPin(page: Page, pin: string) {
  const pinInput = page.getByTestId('pin-input');
  await expect(pinInput).toBeVisible();
  await pinInput.fill(pin);
  await page.getByTestId('pin-submit').click();
}

async function completeM09Mission(page: Page) {
  await page.goto('/play/');
  await expect(page.getByTestId('btn-start-run')).toBeVisible();
  await page.getByTestId('btn-start-run').click();
  await expect(page.getByTestId('play-run-state')).toContainText('Passo 0/3');

  await page.getByTestId('play-opt-water').click();
  await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');

  await page.getByTestId('play-opt-bowl').click();
  await expect(page.getByTestId('play-run-state')).toContainText('Passo 2/3');

  await page.getByTestId('play-opt-table').click();
  await expect(page.getByTestId('play-status')).toContainText(
    'Missão concluída! Recompensa única registrada: sticker-M09.'
  );
}

test.describe('W06 Parents Dashboard & Decor Collection E2E', () => {
  test('1) T-PARENT01 + T-SEC01: Empty state, 5-error PIN cooldown, auto-lock on exit, populated metrics', async ({
    page,
  }) => {
    await completeOnboardingAndDownloadV1(page, 'Luna', 'basic', '2468');

    // Visit /parents/ and enter wrong PIN '0000' 5 times sequentially
    await page.goto('/parents/');
    await expect(page.getByTestId('pin-input')).toBeVisible();

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await page.getByTestId('pin-input').fill('0000');
      await page.getByTestId('pin-submit').click();
      if (attempt < 5) {
        await expect(page.getByTestId('pin-error')).toContainText(`PIN incorreto (${attempt}/5).`);
      }
    }

    await expect(page.getByTestId('pin-error')).toContainText('5 tentativas incorretas. Aguarde 30s.');
    await expect(page.getByTestId('pin-submit')).toBeDisabled();

    // Reload /parents/, unlock with '2468', and verify empty state
    await page.reload();
    await unlockWithPin(page, '2468');
    await expect(page.getByTestId('dashboard-empty-state')).toBeVisible();
    await expect(page.getByTestId('dashboard-empty-state')).toContainText(
      'Sem dados de prática registrados ainda.'
    );

    // Click parents-exit-link to return to /, then visit /parents/ again -> PIN is required again
    await page.getByTestId('parents-exit-link').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('nav-parents')).toBeVisible();

    await page.getByTestId('nav-parents').click();
    await expect(page).toHaveURL(/\/parents\/?$/);
    await expect(page.getByTestId('pin-input')).toBeVisible();
    await expect(page.getByTestId('parent-dashboard')).toHaveCount(0);

    // Go to /play/, start M09, complete all 3 steps (water, bowl, table)
    await completeM09Mission(page);

    // Visit /parents/, unlock with '2468', and verify populated metrics
    await page.goto('/parents/');
    await unlockWithPin(page, '2468');
    const metricsGrid = page.getByTestId('dashboard-metrics-grid');
    await expect(metricsGrid).toBeVisible();
    await expect(page.getByTestId('metric-presented')).toHaveText('3/50');
    await expect(page.getByTestId('metric-consolidated')).toHaveText('0/50');
    await expect(page.getByTestId('metric-due')).toHaveText('0');
    await expect(metricsGrid).toContainText('3 tentativas');
  });

  test('2) FR-008: Decor Collection Persistence across reload', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await completeOnboardingAndDownloadV1(page, 'Luna', 'basic', '2468');
    await completeM09Mission(page);

    await page.goto('/collection/');
    const stageWrap = page.getByTestId('decor-stage-canvas-wrap');
    await expect(stageWrap).toBeVisible();
    await expect(stageWrap.locator('canvas')).toBeVisible({ timeout: 10_000 });

    const equipBtn = page.getByTestId('btn-equip-sticker-M09');
    await expect(equipBtn).toBeVisible();
    await expect(equipBtn).toHaveText('Colocar na casa');

    await equipBtn.click();
    await expect(page.getByTestId('equipped-badge-sticker-M09')).toBeVisible();
    await expect(equipBtn).toHaveText('Remover da casa');

    const skyBtn = page.getByTestId('btn-outfit-explorer-sky');
    await skyBtn.click();
    await expect(skyBtn).toHaveAttribute('aria-pressed', 'true');

    await page.reload();
    await expect(page.getByTestId('decor-stage-canvas-wrap').locator('canvas')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('equipped-badge-sticker-M09')).toBeVisible();
    await expect(page.getByTestId('btn-equip-sticker-M09')).toHaveText('Remover da casa');
    await expect(page.getByTestId('btn-outfit-explorer-sky')).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });
});
