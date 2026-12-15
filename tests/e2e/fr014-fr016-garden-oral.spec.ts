import { expect, test } from '@playwright/test';

test.describe('FR-014 Mundo 2 (My Garden) & FR-016 Repeat with Kitty', () => {
  test('Child plays Mundo 2 My Garden mission, uses optional oral practice, and persists completion', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.getByTestId('onboarding-nickname').fill('Lili');
    await page.getByTestId('onboarding-level').selectOption('basic');
    await page.getByTestId('onboarding-pin').fill('2468');
    await page.getByTestId('onboarding-submit').click();
    await expect(page.getByTestId('nav-play')).toBeVisible();

    await page.getByTestId('wifi-confirm-checkbox').check();
    await page.getByTestId('btn-download-v1').click();
    await expect(page.getByTestId('pack-status')).toContainText('Offline Ready (v1)');

    await page.goto('/play/');
    await page.getByTestId('btn-world-garden').click();
    await expect(page.getByTestId('garden-missions-list')).toBeVisible();

    await page.getByTestId('btn-start-garden-GM02').click();
    await expect(page.getByTestId('garden-mission-runner')).toBeVisible();
    await expect(page.getByTestId('repeat-with-kitty-card')).toBeVisible();

    await page.getByTestId('garden-opt-butterfly').click();
    await expect(page.getByTestId('reward-celebration')).toContainText('Selo do Jardim: Borboleta');

    // FR-016: Optional oral practice graceful fallback & skip
    await page.getByTestId('btn-speech-listen').click();
    await page.getByTestId('btn-speech-skip').click();

    await page.reload();
    await page.getByTestId('btn-world-garden').click();
    await expect(page.getByTestId('btn-world-garden')).toContainText('1/10');
    expect(errors).toEqual([]);
  });
});
