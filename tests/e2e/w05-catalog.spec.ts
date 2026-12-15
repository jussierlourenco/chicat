import { expect, test, type Page } from '@playwright/test';
import { MVP_MISSIONS, MVP_SCENES } from '../../src/content/mvpCatalog';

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

test.describe('W05 Full 20-Mission Catalog & Collection E2E', () => {
  test('Completes all 20 MVP missions (G01..G05 across S01..S05) and earns all 20 stickers', async ({
    page,
  }) => {
    test.setTimeout(process.env.CI ? 240_000 : 120_000);

    await completeOnboardingAndDownloadV1(page, 'Lia', 'basic', '2468');

    await page.getByTestId('nav-play').click();
    await expect(page).toHaveURL(/\/play\/?$/);

    // Verify My Home Map displays all 5 room tabs (S01..S05)
    await expect(page.getByTestId('my-home-map')).toBeVisible();
    expect(MVP_SCENES).toHaveLength(5);
    for (const scene of MVP_SCENES) {
      await expect(page.getByTestId(`room-tab-${scene.id}`)).toBeVisible();
    }

    // Loop over all 20 missions M01..M20
    expect(MVP_MISSIONS).toHaveLength(20);
    for (const mission of MVP_MISSIONS) {
      await page.getByTestId(`room-tab-${mission.sceneId}`).click();
      const startBtn = page.getByTestId(`btn-start-mission-${mission.id}`);
      await expect(startBtn).toBeVisible();
      await startBtn.click();

      expect(mission.steps).toHaveLength(3);
      for (const step of mission.steps) {
        await expect(page.getByTestId('play-run-state')).toContainText(
          `Passo ${step.stepNumber - 1}/3`
        );
        await expect(page.getByTestId('play-step-label')).toHaveText(step.instructionEn);

        if (mission.mechanic === 'G04') {
          await expect(page.getByTestId('g04-sequence-builder')).toBeVisible();
          const orderedTokens = step.orderedTokens ?? [];
          expect(orderedTokens.length).toBeGreaterThan(0);

          if (mission.id === 'M08' && step.stepNumber === 1) {
            const firstBlock = page.getByTestId(`play-seq-block-${orderedTokens[0]}`);
            await firstBlock.click();
            await expect(firstBlock).toBeDisabled();
            await page.getByTestId('btn-seq-undo').click();
            await expect(firstBlock).toBeEnabled();
          }

          for (const tok of orderedTokens) {
            await page.getByTestId(`play-seq-block-${tok}`).click();
          }
          await page.getByTestId('btn-seq-confirm').click();
        } else {
          if (mission.mechanic === 'G05') {
            await expect(page.getByTestId('story-frame-caption')).toBeVisible();
          }
          await page.getByTestId(`play-opt-${step.correctOptionId}`).click();
        }
      }

      await expect(page.getByTestId('play-status')).toContainText(
        `Missão concluída! Recompensa única registrada: ${mission.rewardId}.`
      );
      await expect(page.getByTestId('my-home-map')).toBeVisible();
      await expect(page.getByTestId(`btn-start-mission-${mission.id}`)).toContainText('Concluída');
    }

    // Verify 20/20 completion counter on /play/
    await expect(page.getByText('20/20 missões concluídas')).toBeVisible();

    // Navigate to /collection/ and verify all 20 stickers
    await page.goto('/collection/');
    await expect(page.getByText('20/20 figurinhas conquistadas')).toBeVisible();
    for (const mission of MVP_MISSIONS) {
      await expect(page.getByText(`★ ${mission.rewardId}`, { exact: true })).toBeVisible();
    }
  });
});
