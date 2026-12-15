import { expect, test } from '@playwright/test';

test.describe('FR-014: Reforço Escolar Personalizado (Parents -> Play)', () => {
  test('Parents add school words, persist across reload, and child practices in /play/', async ({ page }) => {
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

    // Open /parents/, unlock with PIN 2468, add 2 school words
    await page.goto('/parents/');
    await page.getByTestId('pin-input').fill('2468');
    await page.getByTestId('pin-submit').click();
    await expect(page.getByTestId('school-word-en')).toBeVisible();

    await page.getByTestId('school-word-en').fill('butterfly');
    await page.getByTestId('school-word-pt').fill('borboleta');
    await page.getByTestId('btn-add-school-word').click();
    await expect(page.getByTestId('school-words-list')).toContainText('butterfly');

    await page.getByTestId('school-word-en').fill('pencil');
    await page.getByTestId('school-word-pt').fill('lápis');
    await page.getByTestId('btn-add-school-word').click();
    await expect(page.getByTestId('school-words-list')).toContainText('pencil');

    // Reload /parents/ and unlock to confirm persistence
    await page.reload();
    await page.getByTestId('pin-input').fill('2468');
    await page.getByTestId('pin-submit').click();
    await expect(page.getByTestId('school-words-list')).toContainText('butterfly');
    await expect(page.getByTestId('school-words-list')).toContainText('pencil');

    // Navigate to /play/ and practice school words
    await page.goto('/play/');
    const practiceBtn = page.getByTestId('btn-open-school-practice');
    await expect(practiceBtn).toBeVisible();
    await practiceBtn.click();

    await expect(page.getByTestId('school-practice-panel')).toBeVisible();
    await page.getByTestId('school-opt-lápis').click();
    await page.getByTestId('school-opt-borboleta').click();
    await expect(page.getByTestId('school-practice-panel')).toHaveCount(0);

    expect(errors).toEqual([]);
  });
});
