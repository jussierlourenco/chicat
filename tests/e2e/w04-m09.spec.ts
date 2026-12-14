import { expect, test, type Page } from '@playwright/test';

const DIAGNOSTIC_CORRECT_ANSWERS = [
  'ball',
  'cat',
  'water',
  'apple',
  'red',
  'sun',
  'door',
  'hands',
  'jump',
  'small',
] as const;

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

async function ensureServiceWorkerReady(page: Page) {
  await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return;
    const reg = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller && reg.active) {
      await new Promise<void>((resolve) => {
        const onControllerChange = () => {
          navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
          resolve();
        };
        navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
        setTimeout(resolve, 2500);
      });
    }
    const cache = await caches.open('lea-shell-v1');
    const playHit = await cache.match('/play/');
    if (!playHit) {
      await cache.add('/play/');
    }
  });
}

async function assertAllVisibleButtonsAccessible(page: Page) {
  const buttons = page.locator('button');
  const count = await buttons.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < count; i += 1) {
    const btn = buttons.nth(i);
    if (await btn.isVisible()) {
      const box = await btn.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  }
}

test.describe('W04 M09 Vertical Slice E2E', () => {
  test('1) M09 Vertical Slice, Audio, Error Scaffolding, Offline Resume & Idempotent Reward (T-GAME01, T-IPAD03, T-DATA01)', async ({
    page,
    context,
  }) => {
    await completeOnboardingAndDownloadV1(page, 'Bia', 'basic', '2468');
    await ensureServiceWorkerReady(page);

    // Navigate to /play/ and verify Phaser <canvas> renders inside m09-phaser-stage
    await page.goto('/play/');
    const stage = page.getByTestId('m09-phaser-stage');
    await expect(stage).toBeVisible();
    const canvas = stage.locator('canvas');
    await expect(canvas).toBeVisible();
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(canvasBox!.width).toBeGreaterThan(0);
    expect(canvasBox!.height).toBeGreaterThan(0);

    // Start M09 and verify audio listen/replay + mute toggle back to unmuted
    await page.getByTestId('btn-start-run').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 0/3');

    await page.getByTestId('btn-audio-listen').click();
    await expect(page.getByTestId('play-status')).toContainText('Ouvindo novamente (sem penalidade).');

    await page.getByTestId('btn-audio-mute').click();
    await expect(page.getByTestId('btn-audio-mute')).toHaveText('Ativar som');
    await expect(page.getByTestId('play-status')).toContainText('Som silenciado.');

    await page.getByTestId('btn-audio-mute').click();
    await expect(page.getByTestId('btn-audio-mute')).toHaveText('Silenciar');
    await expect(page.getByTestId('play-status')).toContainText('Som ativado.');

    // Step 1 at basic level starts with 3 options: water, milk, juice
    await expect(page.getByTestId('play-opt-water')).toBeVisible();
    await expect(page.getByTestId('play-opt-milk')).toBeVisible();
    await expect(page.getByTestId('play-opt-juice')).toBeVisible();

    // Error 1 -> "Try again!"
    await page.getByTestId('play-opt-milk').click();
    await expect(page.getByTestId('play-status')).toContainText('Try again!');

    // Error 2 -> clue banner visible & options reduced to 2 (water + milk)
    await page.getByTestId('play-opt-milk').click();
    await expect(page.getByTestId('play-clue-banner')).toBeVisible();
    await expect(page.getByTestId('play-opt-water')).toBeVisible();
    await expect(page.getByTestId('play-opt-milk')).toBeVisible();
    await expect(page.getByTestId('play-opt-juice')).toHaveCount(0);

    // Error 3 -> "Let us do it together!"
    await page.getByTestId('play-opt-milk').click();
    await expect(page.getByTestId('play-status')).toContainText('Let us do it together!');

    // Tap correct option -> advances to Passo 1/3
    await page.getByTestId('play-opt-water').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');

    // Ensure SW & /play/ assets are cached before going offline, then reload and finish offline
    await ensureServiceWorkerReady(page);
    await context.setOffline(true);
    try {
      await page.reload();
      await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');

      await page.getByTestId('play-opt-bowl').click();
      await expect(page.getByTestId('play-run-state')).toContainText('Passo 2/3');

      await page.getByTestId('play-opt-table').click();
      await expect(page.getByTestId('reward-celebration')).toBeVisible();
      await expect(page.getByTestId('play-status')).toContainText('sticker-M09');
    } finally {
      await context.setOffline(false);
    }

    // Replay M09 and verify idempotent reward on /collection/ (sticker-M09 appears once)
    await page.getByTestId('btn-start-run').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 0/3');

    await page.getByTestId('play-opt-water').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');

    await page.getByTestId('play-opt-bowl').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 2/3');

    await page.getByTestId('play-opt-table').click();
    await expect(page.getByTestId('reward-celebration')).toBeVisible();
    await expect(page.getByTestId('play-status')).toContainText('sticker-M09');

    await page.goto('/collection/');
    await expect(page.getByText('sticker-M09')).toHaveCount(1);
    await expect(page.getByText('sticker-M09')).toBeVisible();
  });

  test('2) Accessibility, Rotation, Pause, PT Help & Diagnostic (T-UI01, T-GAME02, T-GAME03)', async ({
    page,
  }) => {
    await completeOnboardingAndDownloadV1(page, 'Nina', 'intro', '2468');

    await page.goto('/play/');
    await expect(page.getByTestId('m09-phaser-stage').locator('canvas')).toBeVisible();

    await page.getByTestId('btn-start-run').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 0/3');

    // Landscape 1024x768: touch targets >= 44x44 & no horizontal overflow
    await page.setViewportSize({ width: 1024, height: 768 });
    await assertAllVisibleButtonsAccessible(page);
    const landscapeNoOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(landscapeNoOverflow).toBe(true);

    // Portrait 768x1024: touch targets >= 44x44 & no horizontal overflow
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertAllVisibleButtonsAccessible(page);
    const portraitNoOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(portraitNoOverflow).toBe(true);

    // PT help cue
    await page.getByTestId('btn-help-cue').click();
    await expect(page.getByTestId('play-pt-cue')).toBeVisible();

    // Pause & Resume
    await page.getByTestId('btn-pause-run').click();
    await expect(page.getByTestId('pause-overlay')).toBeVisible();
    await page.getByTestId('btn-pause-run').click();
    await expect(page.getByTestId('pause-overlay')).toHaveCount(0);
    await expect(page.getByTestId('play-run-state')).toContainText('Status: active');

    // Complete M09 so sticker-M09 is earned
    await page.getByTestId('play-opt-water').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');
    await page.getByTestId('play-opt-bowl').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 2/3');
    await page.getByTestId('play-opt-table').click();
    await expect(page.getByTestId('reward-celebration')).toBeVisible();
    await expect(page.getByTestId('play-status')).toContainText('sticker-M09');

    // Toggle diagnostic, answer all 10 items correctly -> recommended advanced
    await page.getByTestId('btn-toggle-diagnostic').click();
    await expect(page.getByTestId('diagnostic-panel')).toBeVisible();

    for (let i = 0; i < DIAGNOSTIC_CORRECT_ANSWERS.length; i += 1) {
      await expect(page.getByTestId('diagnostic-panel')).toContainText(`Item ${i + 1}/10`);
      await page.getByTestId(`diag-opt-${DIAGNOSTIC_CORRECT_ANSWERS[i]}`).click();
    }

    await expect(page.getByTestId('diagnostic-summary')).toBeVisible();
    await expect(page.getByTestId('diagnostic-summary')).toContainText('advanced');

    // Verify /collection/ still retains sticker-M09 (BR-007)
    await page.goto('/collection/');
    await expect(page.getByText('sticker-M09')).toBeVisible();
    await expect(page.getByText('sticker-M09')).toHaveCount(1);
  });
});
