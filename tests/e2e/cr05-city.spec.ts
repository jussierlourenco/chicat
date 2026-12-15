import { expect, test } from '@playwright/test';

test('cidade preserva escolhas, cria um enigma e abre o palco', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('onboarding-pin').fill('2468');
  await page.getByTestId('onboarding-submit').click();
  await page.getByTestId('nav-city').click();
  await expect(page.getByRole('heading', { name: 'Estação sob o sofá' })).toBeVisible();
  await page.getByRole('button', { name: 'Ver pista e ajuda' }).click();
  await page.getByRole('button', { name: 'Caixa vermelha' }).last().click();
  await expect(page.getByRole('status')).toContainText('Ouça a pista');
  await page.getByRole('button', { name: 'Caixa azul' }).last().click();
  await page.getByRole('button', { name: 'Abrir a ponte de livro' }).last().click();
  await page.getByRole('button', { name: 'Xícara' }).last().click();
  await expect(page.getByRole('button', { name: 'Próximo capítulo' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Próximo capítulo' })).toBeVisible();
  await page.getByRole('button', { name: 'Criar enigma' }).click();
  await page.getByRole('button', { name: 'Caixa vermelha' }).click();
  await page.getByRole('button', { name: 'Guardar e passar o iPad' }).click();
  await page.getByRole('button', { name: 'Caixa vermelha' }).last().click();
  await expect(page.getByRole('status')).toContainText('encontrou');
  await page.getByRole('button', { name: 'Palco musical' }).click();
  await page.getByRole('button', { name: 'Dó', exact: false }).first().click();
  await expect(page.getByLabel('Sequência musical')).toContainText('Dó');
});
