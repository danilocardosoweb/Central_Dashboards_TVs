import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createCentral } from '../server/app.mjs';
import { loadConfig } from '../server/config.mjs';
import { pprRenderFingerprint } from '../server/ppr-images.mjs';
import { PresenceStore, normalizeHeartbeat } from '../server/tv-status.mjs';

async function waitUntil(check) {
  for (let i = 0; i < 100; i++) {
    if (await check()) return;
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.fail('A atualização não terminou no prazo do teste.');
}

async function setup(pprPublisher) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'central-ppr-auto-'));
  const config = loadConfig({ CENTRAL_DATA_DIR: dir }, path.join(dir, 'missing.json'));
  config.porta = 0;
  const central = createCentral(config, { pprPublisher, pprDelayMs: 5 });
  const port = await central.listen();
  return { central, base: `http://127.0.0.1:${port}` };
}

async function publishFake({ store }) {
  await store.update(payload => ({
    ...payload, ppr: { ...payload.ppr, renderVersion: pprRenderFingerprint(payload.ppr), renderStatus: 'ready' }
  }));
}

const content = value => ({
  enabled: true, updatedAt: new Date().toISOString(),
  indicators: [{ id: 'one', name: 'Produção', result: value }]
});

test('PPR: salvar dispara geração e uma mudança durante o trabalho publica os dados mais recentes', async () => {
  let calls = 0;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const { central, base } = await setup(async args => {
    calls++;
    if (calls === 1) {
      const initial = await args.store.read();
      await gate;
      const latest = await args.store.read();
      if (pprRenderFingerprint(initial.payload.ppr) !== pprRenderFingerprint(latest.payload.ppr)) {
        throw Object.assign(new Error('Os dados mudaram.'), { code: 'PPR_SOURCE_CHANGED' });
      }
    }
    await publishFake(args);
  });
  try {
    const save = async ppr => {
      const row = await central.store.read();
      return fetch(`${base}/api/state`, {
        method: 'PUT', body: JSON.stringify({ payload: { ppr }, expectedRevision: row?.revision || 0 })
      });
    };
    assert.equal((await save(content(50))).status, 200);
    await waitUntil(() => calls === 1);
    assert.equal((await save(content(125))).status, 200);
    release();
    await waitUntil(async () => (await central.store.read()).payload.ppr.renderStatus === 'ready');
    const ppr = (await central.store.read()).payload.ppr;
    assert.equal(ppr.indicators[0].result, 125);
    assert.equal(ppr.renderVersion, pprRenderFingerprint(ppr));
    assert.equal(calls, 2);
  } finally { release(); await central.close(); }
});

test('PPR: falha de geração preserva dados e imagens e permite tentar novamente', async () => {
  let fail = true;
  const { central, base } = await setup(async args => {
    if (fail) throw new Error('Navegador indisponível.');
    await publishFake(args);
  });
  try {
    const ppr = { ...content(75), renderedSlides: [{ imageUrl: '/imagens/ppr/previous/ppr.png' }] };
    await fetch(`${base}/api/state`, { method: 'PUT', body: JSON.stringify({ payload: { ppr }, expectedRevision: 0 }) });
    await waitUntil(async () => (await central.store.read()).payload.ppr.renderStatus === 'error');
    const saved = (await central.store.read()).payload.ppr;
    assert.equal(saved.indicators[0].result, 75);
    assert.equal(saved.renderedSlides[0].imageUrl, '/imagens/ppr/previous/ppr.png');
    assert.match(saved.renderError, /Navegador/);
    fail = false;
    await central.refreshPprImages();
    assert.equal((await central.store.read()).payload.ppr.renderStatus, 'ready');
  } finally { await central.close(); }
});

test('diagnóstico: erro de mídia sobrevive a heartbeat posterior sem erro de conexão', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'central-media-failures-'));
  const presence = new PresenceStore(dir);
  const failure = { id: 'a', title: 'Comunicado', message: 'PNG inválido', at: '2026-11-06T16:00:00Z' };
  const first = normalizeHeartbeat({ stationid: 'tv-1', mediaerror: 'PNG inválido', lastmediafailure: failure });
  await presence.save(first);
  await presence.save(normalizeHeartbeat({ stationid: 'tv-1', syncerror: '', mediaerror: '', lastmediafailure: failure }));
  assert.equal((await presence.load('tv-1')).mediaFailures.length, 1);
  assert.equal((await presence.load('tv-1')).mediaFailures[0].message, 'PNG inválido');
  const invalid = normalizeHeartbeat({ stationid: 'tv-1', imageloadms: Infinity, cachehits: -1, lastmediafailure: { message: '\u0000erro' } });
  assert.equal(invalid.imageLoadMs, 0);
  assert.equal(invalid.cacheHits, 0);
  assert.equal(invalid.lastMediaFailure.message, 'erro');
});
