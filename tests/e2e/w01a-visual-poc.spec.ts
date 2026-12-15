import { expect, test } from '@playwright/test';

const ORIGIN = 'http://127.0.0.1:4174';

test.describe('W01-A Visual Quality & Animation POC', () => {
  test('Renders 5-layer Interactive Dollhouse on /poc-visual/ with FPS telemetry, canvas interactions, same-origin & zero overflow', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('request', (req) => {
      const u = req.url();
      if (!u.startsWith('blob:') && !u.startsWith('data:')) {
        expect(new URL(u).origin).toBe(ORIGIN);
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/poc-visual/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('POC W01-A');
    await expect(page.getByTestId('w01a-phaser-stage')).toBeVisible();
    await expect(page.getByTestId('poc-action-msg')).toContainText('Quarto pronto!');
    await expect(page.getByTestId('poc-fps')).toContainText('FPS');

    const canvas = page.getByTestId('w01a-phaser-stage').locator('canvas');
    await expect(canvas).toBeVisible();

    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      // Tap dresser/drawer on right side (855/1024, 420/768) -> should open drawer and speak "open"
      await expect(async () => {
        await page.mouse.click(box.x + box.width * (855 / 1024), box.y + box.height * (420 / 768));
        await expect(page.getByTestId('poc-word')).toContainText('open', { timeout: 1000 });
      }).toPass({ timeout: 10_000 });

      // Tap lamp (365/1024, 385/768) -> toggles lamp and speaks "lamp"
      await page.mouse.click(box.x + box.width * (365 / 1024), box.y + box.height * (385 / 768));
      await expect(page.getByTestId('poc-word')).toContainText('lamp');

      // Tap explorer girl (475/1024, 515/768) -> selects girl, then tap open floor (460/1024, 680/768) -> walks!
      await page.mouse.click(box.x + box.width * (475 / 1024), box.y + box.height * (515 / 768));
      await expect(page.getByTestId('poc-word')).toContainText('hello');
      await page.mouse.click(box.x + box.width * (460 / 1024), box.y + box.height * (680 / 768));
      await expect(page.getByTestId('poc-word')).toContainText('walk');
    }

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
    expect(pageErrors).toHaveLength(0);
  });
});
