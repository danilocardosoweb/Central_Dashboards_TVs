// Abre o Chromium do Playwright. Se a pasta do navegador sumir por alguns instantes (ex.: outra ferramenta
// atualizando o Playwright), tenta de novo e, por fim, usa o Chromium completo em vez do "headless shell".
import { chromium } from 'playwright';

import { log } from './util.mjs';

const MISSING = /Executable doesn't exist/i;

export async function launchBrowser({ headless = true } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await chromium.launch({ headless });
    } catch (error) {
      lastError = error;
      if (!MISSING.test(String(error?.message))) throw error;
      log('navegador', `Chromium não encontrado (tentativa ${attempt}/3).`);
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
  try {
    return await chromium.launch({ headless, channel: 'chromium' });
  } catch (error) {
    if (!MISSING.test(String(error?.message))) throw error;
    lastError = error;
  }
  // Installed browsers remain available when another Playwright installation
  // replaces the shared browser cache while this long-running server is alive.
  for (const channel of ['chrome', 'msedge']) {
    try {
      const browser = await chromium.launch({ headless, channel });
      log('navegador', `Usando navegador instalado: ${channel}.`);
      return browser;
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error('Não foi possível abrir o navegador de captura. Instale o Chromium com: npx playwright install chromium', { cause: lastError });
}
