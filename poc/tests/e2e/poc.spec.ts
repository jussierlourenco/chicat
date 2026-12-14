import { expect, test, type Page } from '@playwright/test';

async function waitForAppBootstrap(page: Page): Promise<void> {
  await expect(page.getByTestId('phaser-stage').locator('canvas')).toBeVisible();
  await expect(page.getByTestId('run-progress')).toContainText('Status:');
  await expect(page.getByTestId('sw-badge')).not.toHaveText('SW: pending');
}

async function ensureServiceWorkerControlling(page: Page): Promise<void> {
  await expect(page.getByTestId('sw-badge')).toHaveText('SW: registered');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const hasController = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
  if (!hasController) {
    await page.reload();
    await waitForAppBootstrap(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
  } else {
    // Reload once online after SW is active so Next.js static chunks are cached into SHELL_CACHE
    await page.reload();
    await waitForAppBootstrap(page);
  }
}

test.describe('POC W01 E2E Validation', () => {
  test('T-IPAD01: PWA metadata, Apple icons, viewport-fit=cover, and SW registration', async ({ page }) => {
    await page.goto('/');
    await waitForAppBootstrap(page);

    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBe('/manifest.webmanifest');

    const appleTouchIconHref = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
    expect(appleTouchIconHref).toBe('/icons/apple-touch-icon.png');

    const appleCapable = await page
      .locator('meta[name="apple-mobile-web-app-capable"], meta[name="mobile-web-app-capable"]')
      .first()
      .getAttribute('content');
    expect(appleCapable).toBe('yes');

    const appleTitle = await page.locator('meta[name="apple-mobile-web-app-title"]').getAttribute('content');
    expect(appleTitle).toBe('English Cat');

    const appleStatusBar = await page
      .locator('meta[name="apple-mobile-web-app-status-bar-style"]')
      .getAttribute('content');
    expect(appleStatusBar).toBe('default');

    const viewportContent = await page.locator('meta[name="viewport"]').getAttribute('content');
    expect(viewportContent).toContain('viewport-fit=cover');

    await expect(page.getByTestId('sw-badge')).toHaveText('SW: registered');
    const swScope = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      return reg.scope;
    });
    expect(swScope).toContain('http://127.0.0.1:4173/');
  });

  test('T-IPAD02: Phaser canvas, orientation rotation without overflow, >=44px targets, reduced motion, DOM fallback', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/');
    await waitForAppBootstrap(page);

    const canvas = page.getByTestId('phaser-stage').locator('canvas');
    await expect(canvas).toBeVisible();

    const landscapeBox = await canvas.boundingBox();
    expect(landscapeBox).not.toBeNull();
    expect(landscapeBox!.width).toBeGreaterThan(200);
    expect(landscapeBox!.height).toBeGreaterThan(150);

    const landscapeOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(landscapeOverflow.scrollWidth).toBeLessThanOrEqual(landscapeOverflow.innerWidth);

    // Rotate to portrait 768x1024
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(canvas).toBeVisible();

    const portraitBox = await canvas.boundingBox();
    expect(portraitBox).not.toBeNull();
    expect(portraitBox!.width).toBeGreaterThan(200);
    expect(portraitBox!.height).toBeGreaterThan(150);

    const portraitOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(portraitOverflow.scrollWidth).toBeLessThanOrEqual(portraitOverflow.innerWidth);

    // Validate all interactive buttons meet >= 44x44px hit-target size
    const buttons = page.locator('button:visible');
    const buttonCount = await buttons.count();
    expect(buttonCount).toBeGreaterThan(0);
    for (let i = 0; i < buttonCount; i += 1) {
      const box = await buttons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    // Reduced motion toggle
    const reducedMotionBtn = page.getByTestId('btn-reduced-motion');
    const initialText = await reducedMotionBtn.textContent();
    await reducedMotionBtn.click();
    const toggledText = await reducedMotionBtn.textContent();
    expect(toggledText).not.toBe(initialText);
    expect(toggledText).toMatch(/Movimento: (Reduzido|Normal)/);
    await reducedMotionBtn.click();
    await expect(reducedMotionBtn).toHaveText(initialText ?? 'Movimento: Normal');

    // DOM hotspot fallback updates live-status
    await page.getByTestId('dom-hotspot-fallback').click();
    await expect(page.getByTestId('live-status')).toContainText('Alternativa DOM para hotspot executada.');
  });

  test('T-IPAD03: Audio starts locked, unlocks & plays on gesture, replays, and mutes cleanly', async ({ page }) => {
    await page.goto('/');
    await waitForAppBootstrap(page);

    await expect(page.getByTestId('diag-audio-unlocked')).toHaveText('não');
    await expect(page.getByTestId('diag-audio-counts')).toHaveText('0 / 0');

    await page.getByTestId('btn-unlock-audio').click();
    await expect(page.getByTestId('diag-audio-unlocked')).toHaveText('sim');
    const countsAfterUnlock = (await page.getByTestId('diag-audio-counts').textContent()) ?? '';
    const [playCountAfterUnlock] = countsAfterUnlock.split('/').map((s) => Number(s.trim()));
    expect(playCountAfterUnlock).toBeGreaterThanOrEqual(1);

    // Wait for the ~0.71s synthetic voice clip to finish so duplicate-playback guard does not dedupe replay
    await page.waitForTimeout(1000);

    await page.getByTestId('btn-replay-audio').click();
    await expect(page.getByTestId('live-status')).toContainText('Áudio repetido por gesto (played).');
    const countsAfterReplay = (await page.getByTestId('diag-audio-counts').textContent()) ?? '';
    const [playCountAfterReplay, replayCountAfterReplay] = countsAfterReplay.split('/').map((s) => Number(s.trim()));
    expect(playCountAfterReplay).toBeGreaterThan(playCountAfterUnlock);
    expect(replayCountAfterReplay).toBeGreaterThanOrEqual(1);

    const muteBtn = page.getByTestId('btn-mute-audio');
    await expect(muteBtn).toHaveText('Silenciar');
    await muteBtn.click();
    await expect(muteBtn).toHaveText('Ativar som');
    await expect(page.getByTestId('live-status')).toContainText('Som silenciado');

    await muteBtn.click();
    await expect(muteBtn).toHaveText('Silenciar');
    await expect(page.getByTestId('live-status')).toContainText('Som ativado');
  });

  test('T-OFF01: Pack download & SHA-256 verification, corrupt hash rejection, and full offline reload', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await waitForAppBootstrap(page);
    await ensureServiceWorkerControlling(page);

    await page.getByTestId('btn-download-pack').click();
    await expect(page.getByTestId('pack-badge')).toHaveText('Pack Ready (poc-v1)');
    await expect(page.getByTestId('diag-pack-assets')).toHaveText('5/5');

    // Corrupt hash simulation rejects staged update while preserving active Pack Ready
    await page.getByTestId('btn-corrupt-pack').click();
    await expect(page.getByTestId('live-status')).toContainText('Proteção de hash ativa:');
    await expect(page.getByTestId('pack-badge')).toHaveText('Pack Ready (poc-v1)');
    await expect(page.getByTestId('diag-pack-assets')).toHaveText('5/5');

    try {
      await context.setOffline(true);
      await page.reload();
      await waitForAppBootstrap(page);

      await expect(page.getByTestId('network-badge')).toHaveText('Offline');
      await expect(page.getByTestId('pack-badge')).toHaveText('Pack Ready (poc-v1)');
      await expect(page.getByTestId('diag-pack-assets')).toHaveText('5/5');

      // Verify Phaser canvas & step interaction still work offline
      const canvas = page.getByTestId('phaser-stage').locator('canvas');
      await expect(canvas).toBeVisible();
      const box = await canvas.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(200);

      await page.getByTestId('option-water').click();
      await expect(page.getByTestId('run-progress')).toContainText('Passo 1/3');
    } finally {
      await context.setOffline(false);
    }
  });

  test('T-DATA01: Atomic IDB checkpointing, reload recovery, v1->v2 additive migration, and abort safety', async ({
    page,
  }) => {
    await page.goto('/');
    await waitForAppBootstrap(page);
    await expect(page.getByTestId('run-progress')).toContainText('Passo 0/3');

    await page.getByTestId('option-water').click();
    await expect(page.getByTestId('run-progress')).toContainText('Passo 1/3');
    await expect(page.getByTestId('diag-attempts')).toHaveText('1');

    await page.reload();
    await waitForAppBootstrap(page);
    await expect(page.getByTestId('run-progress')).toContainText('Passo 1/3');
    await expect(page.getByTestId('diag-attempts')).toHaveText('1');

    await page.getByTestId('option-bowl').click();
    await expect(page.getByTestId('run-progress')).toContainText('Passo 2/3');
    await expect(page.getByTestId('diag-attempts')).toHaveText('2');

    await page.getByTestId('btn-migrate-v2').click();
    await expect(page.getByTestId('diag-idb-schema')).toHaveText('v2');
    await expect(page.getByTestId('diag-migration')).toContainText('1 runs, 2 attempts');

    await page.reload();
    await waitForAppBootstrap(page);
    await expect(page.getByTestId('diag-idb-schema')).toHaveText('v2');
    await expect(page.getByTestId('run-progress')).toContainText('Passo 2/3');
    await expect(page.getByTestId('diag-attempts')).toHaveText('2');

    await page.getByTestId('btn-abort-tx').click();
    await expect(page.getByTestId('live-status')).toContainText('Transação abortada preservou estado anterior.');
    await expect(page.getByTestId('diag-attempts')).toHaveText('2');
  });

  test('T-PERF01: Cold start timings online/offline, tap latency <= 150ms, and Phaser FPS telemetry', async ({
    page,
    context,
  }, testInfo) => {
    const onlineStart = performance.now();
    await page.goto('/');
    await waitForAppBootstrap(page);
    const onlineColdStartMs = Number((performance.now() - onlineStart).toFixed(2));
    expect(onlineColdStartMs).toBeLessThan(5000);

    // Prepare SW + offline pack before measuring offline cold start
    await ensureServiceWorkerControlling(page);
    await page.getByTestId('btn-download-pack').click();
    await expect(page.getByTestId('pack-badge')).toHaveText('Pack Ready (poc-v1)');

    let offlineColdStartMs = 0;
    try {
      await context.setOffline(true);
      const offlineStart = performance.now();
      await page.reload();
      await waitForAppBootstrap(page);
      offlineColdStartMs = Number((performance.now() - offlineStart).toFixed(2));
      expect(offlineColdStartMs).toBeLessThan(3000);
      await expect(page.getByTestId('network-badge')).toHaveText('Offline');
    } finally {
      await context.setOffline(false);
    }

    // Trigger tap interaction and wait for both tap latency and Phaser 20-frame FPS estimate
    await page.getByTestId('option-water').click();
    await expect(page.getByTestId('diag-perf')).toHaveText(/\d+(\.\d+)? ms \/ \d+ fps/);

    const perfText = ((await page.getByTestId('diag-perf').textContent()) ?? '').trim();
    const match = perfText.match(/^(\d+(?:\.\d+)?)\s*ms\s*\/\s*(\d+)\s*fps$/);
    expect(match).not.toBeNull();
    const tapLatencyMs = Number(match![1]);
    const fps = Number(match![2]);

    expect(tapLatencyMs).toBeLessThanOrEqual(150);
    expect(fps).toBeGreaterThan(0);

    console.log(
      `[T-PERF01][${testInfo.project.name}] onlineColdStartMs=${onlineColdStartMs}ms offlineColdStartMs=${offlineColdStartMs}ms tapLatencyMs=${tapLatencyMs}ms fps=${fps}`
    );
  });
});
