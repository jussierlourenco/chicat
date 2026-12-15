import { expect, test, type Page } from '@playwright/test';

const ORIGIN = 'http://127.0.0.1:4174';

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

test.describe('W07 Release Qualification & QA', () => {
  test('1) T-OFF01 + T-PERF01 + T-SEC03: Cold start budgets, SW offline play, tap latency & same-origin/zero-cookie', async ({
    page,
    context,
  }) => {
    const requestedUrls: string[] = [];
    const pageErrors: string[] = [];

    page.on('request', (req) => {
      const url = req.url();
      requestedUrls.push(url);
      if (!url.startsWith('blob:') && !url.startsWith('data:')) {
        expect(new URL(url).origin).toBe(ORIGIN);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    const onlineStart = Date.now();
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByTestId('onboarding-nickname')).toBeVisible();
    const onlineColdStartMs = Date.now() - onlineStart;
    expect(onlineColdStartMs).toBeLessThanOrEqual(5000);

    await page.getByTestId('onboarding-nickname').fill('Luna');
    await page.getByTestId('onboarding-level').selectOption('basic');
    await page.getByTestId('onboarding-pin').fill('2468');
    await page.getByTestId('onboarding-submit').click();
    await expect(page.getByTestId('nav-play')).toBeVisible();

    await page.getByTestId('wifi-confirm-checkbox').check();
    await page.getByTestId('btn-download-v1').click();
    await expect(page.getByTestId('pack-status')).toContainText('Offline Ready (v1)');

    // Warm all routes into Service Worker lea-shell-v1 cache before going offline
    await page.goto('/play/', { waitUntil: 'load' });
    await expect(page.getByTestId('my-home-map')).toBeVisible();
    await page.goto('/collection/', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goto('/', { waitUntil: 'load' });

    const swControlled = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    expect(swControlled).toBe(true);

    // Reload once so the active Service Worker claims/controls navigation requests cleanly
    await page.reload({ waitUntil: 'load' });

    // Switch browser context strictly offline (T-OFF01)
    await context.setOffline(true);
    try {
      const offlineStart = Date.now();
      await page.goto('/play/', { waitUntil: 'load' });
      await expect(page.getByTestId('btn-start-run')).toBeVisible();
      const offlineColdStartMs = Date.now() - offlineStart;
      expect(offlineColdStartMs).toBeLessThanOrEqual(3000);

      await page.getByTestId('btn-start-run').click();
      await expect(page.getByTestId('play-run-state')).toContainText('Passo 0/3');

      const tapStart = Date.now();
      await page.getByTestId('play-opt-water').click();
      await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');
      const tapLatencyMs = Date.now() - tapStart;
      expect(tapLatencyMs).toBeLessThanOrEqual(process.env.CI ? 1500 : 350);

      await page.getByTestId('play-opt-bowl').click();
      await expect(page.getByTestId('play-run-state')).toContainText('Passo 2/3');
      await page.getByTestId('play-opt-table').click();
      await expect(page.getByTestId('play-status')).toContainText(
        'Missão concluída! Recompensa única registrada: sticker-M09.'
      );

      // Navigate offline to /collection/ and verify earned sticker
      await page.goto('/collection/', { waitUntil: 'load' });
      await expect(page.getByText('sticker-M09')).toBeVisible();

      console.info(
        `[W07-PERF] browser=${test.info().project.name} onlineColdMs=${onlineColdStartMs} offlineColdMs=${offlineColdStartMs} tapMs=${tapLatencyMs}`
      );
    } finally {
      await context.setOffline(false);
    }

    const cookies = await context.cookies();
    expect(cookies).toHaveLength(0);
    expect(pageErrors).toHaveLength(0);
    expect(requestedUrls.length).toBeGreaterThan(0);
  });

  test('2) T-UI01: Accessibility, landmarks, >=44px touch targets, keyboard focus & zero horizontal overflow across 1024x768 & 768x1024', async ({
    page,
  }) => {
    await completeOnboardingAndDownloadV1(page, 'Sol', 'basic', '2468');

    const routes: Array<{ path: string; needsPin: boolean }> = [
      { path: '/', needsPin: false },
      { path: '/play/', needsPin: false },
      { path: '/collection/', needsPin: false },
      { path: '/parents/', needsPin: true },
      { path: '/parents/settings/', needsPin: true },
      { path: '/parents/backup/', needsPin: true },
    ];

    const viewports = [
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);

      for (const route of routes) {
        await page.goto(route.path);
        if (route.needsPin) {
          await unlockWithPin(page, '2468');
        }

        await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
        await expect(page.locator('main')).toBeVisible();
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

        if (route.path === '/play/') {
          await expect(page.locator('[aria-live="polite"]').first()).toBeAttached();
        }

        // Verify zero horizontal overflow
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          overflow.scrollWidth,
          `Horizontal overflow on ${route.path} at ${vp.width}x${vp.height}`
        ).toBeLessThanOrEqual(overflow.innerWidth + 1);

        // Verify interactive buttons/nav/inputs (excluding compact checkboxes inside >=44px labels) meet >=44x44px hit target
        const smallTargets = await page.evaluate(() => {
          const selectors = 'button, nav a, select, input:not([type="checkbox"]):not([type="file"])';
          const els = Array.from(document.querySelectorAll<HTMLElement>(selectors));
          const bad: Array<{ tag: string; testid: string | null; w: number; h: number }> = [];
          for (const el of els) {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.width < 43.5 || rect.height < 43.5) {
              bad.push({
                tag: el.tagName,
                testid: el.getAttribute('data-testid'),
                w: Math.round(rect.width),
                h: Math.round(rect.height),
              });
            }
          }
          return bad;
        });
        expect(
          smallTargets,
          `Touch targets <44px on ${route.path} at ${vp.width}x${vp.height}: ${JSON.stringify(smallTargets)}`
        ).toEqual([]);

        // Verify keyboard focus moves onto an interactive element via Tab
        await page.keyboard.press('Tab');
        const hasActiveFocus = await page.evaluate(
          () => document.activeElement !== null && document.activeElement !== document.body
        );
        expect(hasActiveFocus).toBe(true);
      }
    }
  });

  test('3) T-UPD01 + Rollback + T-GAME01: Stage v2 without breaking active v1 run, activate v2 at boundary, audio replay & backup rollback', async ({
    page,
  }) => {
    await completeOnboardingAndDownloadV1(page, 'Mia', 'basic', '2468');

    // Start M09, advance to Passo 1/3, replay audio without blocking, then pause
    await page.goto('/play/');
    await page.getByTestId('btn-start-run').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 0/3');

    await page.getByTestId('btn-audio-listen').click();
    await expect(page.getByTestId('btn-audio-listen')).toContainText('Ouvir novamente');
    await page.getByTestId('btn-audio-mute').click();
    await expect(page.getByTestId('btn-audio-mute')).toContainText('Ativar som');
    await page.getByTestId('btn-audio-mute').click();
    await expect(page.getByTestId('btn-audio-mute')).toContainText('Silenciar');
    await page.getByTestId('play-opt-water').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3');

    await page.getByTestId('btn-pause-run').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Status: paused');

    // Stage v2 in /parents/ while v1 remains active
    await page.goto('/parents/');
    await unlockWithPin(page, '2468');
    await page.getByTestId('parents-wifi-checkbox').check();
    await page.getByTestId('parents-stage-v2').click();
    await expect(page.getByTestId('parents-active-pack')).toHaveText('v1');
    await expect(page.getByTestId('parents-staged-pack')).toHaveText('v2');

    // Complete paused M09 run cleanly before activating v2
    await page.goto('/play/');
    await expect(page.getByTestId('staged-update-banner')).toBeVisible();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3 · Status: paused');
    await page.getByTestId('btn-pause-run').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 1/3 · Status: active');
    await page.getByTestId('play-opt-bowl').click();
    await expect(page.getByTestId('play-run-state')).toContainText('Passo 2/3');
    await page.getByTestId('play-opt-table').click();
    await expect(page.getByTestId('play-status')).toContainText(
      'Missão concluída! Recompensa única registrada: sticker-M09.'
    );

    // Activate v2 at mission boundary
    await page.goto('/parents/');
    await unlockWithPin(page, '2468');
    await page.getByTestId('parents-activate-staged').click();
    await expect(page.getByTestId('parents-active-pack')).toHaveText('v2');
    await expect(page.getByTestId('parents-staged-pack')).toHaveText('nenhum');

    // Export backup, wipe profile, and restore cleanly (rollback / recovery verification)
    await page.goto('/parents/backup/');
    await unlockWithPin(page, '2468');
    await page.getByTestId('btn-export-backup').click();
    const exportedJson = await page.getByTestId('exported-json-preview').inputValue();
    expect(exportedJson).not.toContain('pinHash');
    expect(exportedJson).not.toContain('pinSalt');

    await page.getByTestId('btn-delete-profile').click();
    await page.getByTestId('btn-delete-profile').click();
    await expect(page.getByTestId('backup-status')).toContainText('Perfil local apagado');

    await page.goto('/');
    await page.getByTestId('onboarding-restore-link').click();
    await page.getByTestId('backup-json-input').fill(exportedJson);
    await page.getByTestId('btn-preview-backup').click();
    await expect(page.getByTestId('backup-preview-box')).toContainText('Backup íntegro e válido!');
    await page.getByTestId('restore-new-pin').fill('9753');
    await page.getByTestId('btn-confirm-import').click();
    await unlockWithPin(page, '9753');
    await expect(page.getByTestId('backup-status')).toContainText('Backup restaurado atomicamente');

    await page.goto('/collection/');
    await expect(page.getByText('sticker-M09')).toBeVisible();
  });
});
