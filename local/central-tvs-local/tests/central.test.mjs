import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { createCentral } from '../server/app.mjs';
import { captureNext, requestFullCapture, runCaptureQueue } from '../server/capture.mjs';
import { loadConfig } from '../server/config.mjs';
import { absolutizeLocalUrls, relativizeLocalUrls, StateStore } from '../server/store.mjs';
import { classifyPresence, normalizeHeartbeat } from '../server/tv-status.mjs';

async function tempDir() { return fs.mkdtemp(path.join(os.tmpdir(), 'central-local-')); }

async function startCentral() {
  const dir = await tempDir();
  const config = loadConfig({ CENTRAL_PORT: '0', CENTRAL_DATA_DIR: dir }, path.join(dir, 'nao-existe.json'));
  config.porta = 0;
  const central = createCentral(config);
  const port = await central.listen();
  return { central, dir, base: `http://127.0.0.1:${port}` };
}

const json = async response => response.json();

test('vídeo: entrega trechos, sufixo e rejeita intervalos fora do arquivo', async () => {
  const { central, dir, base } = await startCentral();
  try {
    await fs.mkdir(path.join(dir, 'avisos'), { recursive: true });
    await fs.writeFile(path.join(dir, 'avisos', 'video.mp4'), Buffer.from('0123456789'));
    const part = await fetch(`${base}/avisos/video.mp4`, { headers: { Range: 'bytes=2-5' } });
    assert.equal(part.status, 206);
    assert.equal(part.headers.get('content-range'), 'bytes 2-5/10');
    assert.equal(await part.text(), '2345');
    const suffix = await fetch(`${base}/avisos/video.mp4`, { headers: { Range: 'bytes=-3' } });
    assert.equal(await suffix.text(), '789');
    const head = await fetch(`${base}/avisos/video.mp4`, { method: 'HEAD', headers: { Range: 'bytes=8-' } });
    assert.equal(head.status, 206);
    assert.equal(head.headers.get('content-length'), '2');
    assert.equal(await head.text(), '');
    const invalid = await fetch(`${base}/avisos/video.mp4`, { headers: { Range: 'bytes=99-100' } });
    assert.equal(invalid.status, 416);
    assert.equal(invalid.headers.get('content-range'), 'bytes */10');
  } finally { await central.close(); }
});

test('estado: grava com revisão, detecta conflito e guarda backup', async () => {
  const dir = await tempDir();
  const store = new StateStore(dir);
  assert.equal(await store.read(), null);
  const first = await store.update(() => ({ urls: [{ id: 1 }] }), { expectedRevision: 0 });
  assert.equal(first.row.revision, 1);
  const stale = await store.update(() => ({ urls: [] }), { expectedRevision: 0 });
  assert.equal(stale.conflict, true);
  assert.equal((await store.read()).payload.urls.length, 1);
  const second = await store.update(p => ({ ...p, extra: true }), { expectedRevision: 1 });
  assert.equal(second.row.revision, 2);
  const backups = await fs.readdir(path.join(dir, 'estado', 'backups'));
  assert.equal(backups.length, 1);
});

test('estado: gravações simultâneas não se perdem', async () => {
  const store = new StateStore(await tempDir());
  await Promise.all(Array.from({ length: 12 }, (_, i) => store.update(p => ({ ...p, [`k${i}`]: i }))));
  const row = await store.read();
  assert.equal(row.revision, 12);
  assert.equal(Object.keys(row.payload).length, 12);
});

test('links locais: guardados sem o endereço da máquina e devolvidos com o endereço de quem pediu', () => {
  const saved = relativizeLocalUrls({ urls: [{ rokuImageUrl: 'http://192.168.0.122:8787/imagens/dashboards/a/slot-1.png?v=5', outro: 'https://exemplo.com/x.png' }] });
  assert.equal(saved.urls[0].rokuImageUrl, '/imagens/dashboards/a/slot-1.png?v=5');
  assert.equal(saved.urls[0].outro, 'https://exemplo.com/x.png');
  const served = absolutizeLocalUrls(saved, 'http://192.168.0.159:8787');
  assert.equal(served.urls[0].rokuImageUrl, 'http://192.168.0.159:8787/imagens/dashboards/a/slot-1.png?v=5');
});

test('sinal das TVs: aceita chaves em minúsculas (Roku) e classifica online/instável/offline', () => {
  const hb = normalizeHeartbeat({ stationid: 'tv-1', stationname: 'TV Prensas', currentindex: '3' }, new Date('2026-10-15T10:00:00Z'));
  assert.equal(hb.stationId, 'tv-1');
  assert.equal(hb.currentIndex, 3);
  assert.equal(classifyPresence(hb, new Date('2026-10-15T10:01:00Z')).status, 'online');
  assert.equal(classifyPresence(hb, new Date('2026-10-15T10:04:00Z')).status, 'unstable');
  assert.equal(classifyPresence(hb, new Date('2026-10-15T10:10:00Z')).status, 'offline');
  assert.equal(classifyPresence(null).status, 'offline');
});

test('servidor: estado, conflito, endereço dos arquivos, avisos com imagem e sinal da TV', async () => {
  const { central, base } = await startCentral();
  try {
    assert.equal((await fetch(`${base}/api/state`)).status, 404);
    const payload = { urls: [{ id: 'd1', name: 'Painel', rokuImageUrl: '/imagens/dashboards/d1/slot-0.png?v=1' }], stations: [{ id: 'tv-1', name: 'TV Prensas', areaId: 'producao' }] };
    const saved = await fetch(`${base}/api/state`, { method: 'PUT', body: JSON.stringify({ payload, expectedRevision: 0 }) });
    assert.equal(saved.status, 200);
    assert.equal((await json(saved)).revision, 1);

    const conflict = await fetch(`${base}/api/state`, { method: 'PUT', body: JSON.stringify({ payload, expectedRevision: 0 }) });
    assert.equal(conflict.status, 409);

    const read = await json(await fetch(`${base}/api/state`, { headers: { Host: '192.168.0.122:8787' } }).catch(() => fetch(`${base}/api/state`)));
    assert.match(read.payload.urls[0].rokuImageUrl, /\/imagens\/dashboards\/d1\/slot-0\.png\?v=1$/);
    assert.ok(read.payload.urls[0].rokuImageUrl.startsWith('http'));

    // aviso com imagem: pede autorização, envia e baixa de volta
    assert.equal((await json(await fetch(`${base}/api/media-config`))).enabled, true);
    const grant = await json(await fetch(`${base}/api/media-upload`, { method: 'POST', body: JSON.stringify({ mimeType: 'image/png', size: 4 }) }));
    const put = await fetch(grant.uploadUrl.replace(/^http:\/\/[^/]+/, base), { method: 'PUT', body: Buffer.from([137, 80, 78, 71]) });
    assert.equal(put.status, 200);
    const back = await fetch(grant.readUrl.replace(/^http:\/\/[^/]+/, base));
    assert.equal(back.status, 200);
    assert.equal(back.headers.get('content-type'), 'image/png');
    assert.equal((await fetch(`${base}/api/media-upload`, { method: 'POST', body: JSON.stringify({ mimeType: 'application/x-msdownload', size: 4 }) })).status, 400);

    // sinal de vida de uma TV cadastrada e de uma desconhecida
    const ok = await fetch(`${base}/api/tv-status`, { method: 'POST', body: JSON.stringify({ stationid: 'tv-1', stationname: 'TV Prensas', playlistcount: 5 }) });
    assert.equal(ok.status, 200);
    assert.equal((await fetch(`${base}/api/tv-status`, { method: 'POST', body: JSON.stringify({ stationid: 'tv-x', stationname: 'Outra' }) })).status, 409);
    const summary = await json(await fetch(`${base}/api/tv-status`));
    assert.equal(summary.counts.online, 1);

    // segurança: não deixa sair da pasta
    assert.notEqual((await fetch(`${base}/imagens/..%2F..%2Festado%2Fcentral.json`)).status, 200);
    assert.ok([404, 405].includes((await fetch(`${base}/api/media-put/../../x.png`, { method: 'PUT', body: 'x' })).status));
  } finally {
    await central.close();
  }
});

test('captura: fila de um dashboard por vez, imagem gravada e links atualizados', async () => {
  const dir = await tempDir();
  const store = new StateStore(dir);
  const config = loadConfig({}, path.join(dir, 'x.json'));
  await store.update(() => ({ urls: [
    { id: 'a', name: 'A', combined: 'https://app.powerbi.com/view?r=1' },
    { id: 'b', name: 'B', combined: 'https://app.powerbi.com/view?r=2' },
    { id: 'c', name: 'Aviso', combined: 'https://exemplo.com/x' },
    { id: 'u', name: 'Usinagem', type: 'usinagem-screen', combined: 'http://localhost:8787/dashboards/usinagem.html' }
  ] }));
  assert.equal(await requestFullCapture(store), 3);          // Power BI e telas próprias da Usinagem entram na fila
  const fake = async (_page, dashboard) => ({ id: dashboard.id, name: dashboard.name, ok: dashboard.id !== 'b', capturedAt: new Date().toISOString(), image: Buffer.from('png'), error: 'falhou de propósito' });
  const withoutBrowser = { store, config, dataDir: dir, captureFn: fake };

  // captureNext abre o navegador de verdade; aqui a captura é simulada trocando o Chromium por um objeto vazio
  const playwright = await import('playwright');
  const originalLaunch = playwright.chromium.launch;
  playwright.chromium.launch = async () => ({ newContext: async () => ({ newPage: async () => ({ close: async () => {} }), close: async () => {} }), close: async () => {} });
  try {
    const summary = await runCaptureQueue(withoutBrowser);
    assert.deepEqual(summary, { successes: 2, failures: 1 });
  } finally {
    playwright.chromium.launch = originalLaunch;
  }
  const row = await store.read();
  const a = row.payload.urls.find(d => d.id === 'a');
  const b = row.payload.urls.find(d => d.id === 'b');
  const u = row.payload.urls.find(d => d.id === 'u');
  assert.equal(a.rokuCaptureStatus, 'ok');
  assert.match(a.rokuImageUrl, /^\/imagens\/dashboards\/a\/slot-[0-2]\.png\?v=\d+$/);
  assert.equal(b.rokuCaptureStatus, 'error');
  assert.equal(u.rokuCaptureStatus, 'ok');
  assert.equal(row.payload.capture.status, 'partial');
  assert.ok((await fs.stat(path.join(dir, 'imagens', 'dashboards', 'a', a.rokuImageUrl.split('/').pop().split('?')[0]))).size > 0);
  assert.equal((await captureNext(withoutBrowser)).skipped, true);   // fila vazia: nada a fazer
});
