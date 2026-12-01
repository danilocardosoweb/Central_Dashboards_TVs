// Integration smoke test against an isolated local Central, never the live data.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { createCentral } from '../server/app.mjs';
import { loadConfig } from '../server/config.mjs';

const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'central-web-qa-'));
const config = loadConfig({ CENTRAL_DATA_DIR: dir }, path.join(dir, 'missing.json'));
config.porta = 0;
const central = createCentral(config);
const port = await central.listen();
const base = `http://127.0.0.1:${port}`;
let browser;
try {
  await central.store.update(() => ({
    urls: [], stations: [{ id: 'station-default', name: 'Esta TV', areaId: 'geral' }],
    areas: [{ id: 'geral', name: 'Geral' }], alerts: [], settings: {},
    ppr: { enabled: false, indicators: [] }
  }));
  browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.request().url().startsWith(base) || route.request().url().startsWith('data:')
    ? route.continue() : route.abort());
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof normalizeAlertRecord === 'function' && typeof newAlert === 'function');
  const result = await page.evaluate(() => {
    newAlert();
    document.getElementById('alertDuration').value = '20';
    document.getElementById('alertVideoPlaybackMode').value = 'duration';
    alertEditorMediaType = 'video';
    updateAlertPreview();
    return {
      draft: getAlertDraft().videoPlaybackMode,
      legacy: normalizeAlertRecord({ mediaType: 'video' }).videoPlaybackMode,
      shown: document.getElementById('alertVideoPlaybackControls').style.display
    };
  });
  assert.deepEqual(result, { draft: 'duration', legacy: 'full', shown: 'block' });
  assert.deepEqual(errors, []);
  console.log('Central web: carregamento, formulário de vídeo e compatibilidade com avisos antigos OK.');
} finally {
  await browser?.close();
  await central.close();
}
