import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { parsePprNumber, pprResultFor, pprRenderFingerprint, buildPprImageSlides, buildPprSlideHtml } from '../server/ppr-images.mjs';
import { publishPprImages, pprImagesExist } from '../server/ppr.mjs';
import { StateStore } from '../server/store.mjs';

const config = () => ({ enabled: true, title: 'PPR', updatedAt: '2026-11-01T10:00:00Z', referencePeriod: '2026/2027', indicators: [{ id: 'i', name: 'Produção', result: 125, unit: 'kg/h', referenceDate: '2026-11-01', updatedAt: '2026-11-01T10:00:00Z' }] });
const image = await sharp({ create: { width: 1920, height: 1080, channels: 3, background: '#fff' } }).png().toBuffer();
async function makeStore() {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ppr-publication-'));
  const store = new StateStore(dataDir);
  await store.update(() => ({ ppr: config(), untouched: true }));
  return { dataDir, store };
}
function fakeRenderer(hook) {
  let serial = 0;
  return async ({ dataDir, ppr }) => {
    await hook?.();
    const generation = `rev-test-${++serial}`;
    const folder = path.join(dataDir, 'imagens', 'ppr', generation);
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, 'ppr-i.png'), image);
    return { fingerprint: pprRenderFingerprint(ppr), generation, generatedAt: new Date().toISOString(), slides: [{ id: 'ppr-i', imageUrl: `/imagens/ppr/${generation}/ppr-i.png`, objectName: `ppr/${generation}/ppr-i.png`, width: 1920, height: 1080 }] };
  };
}

test('PPR: números pt-BR, zero real, ausência de resultado e limites por perfil', () => {
  assert.equal(parsePprNumber('125,50'), 125.5);
  assert.equal(parsePprNumber('1.234,50'), 1234.5);
  assert.equal(parsePprNumber('125.50'), 125.5);
  for (const value of ['', ' ', null, undefined, false, true, '12abc', '1,2,3', '1.23,4', Infinity]) assert.equal(parsePprNumber(value), null, String(value));
  assert.equal(pprResultFor({ result: 0 }), 0);
  assert.equal(pprResultFor({ result: '0' }), 0);
  assert.equal(pprResultFor({ result: 101, evaluationProfile: 'audit-score' }), null);
  assert.equal(pprResultFor({ result: 120, evaluationProfile: 'returns' }), 120);
  assert.equal(pprResultFor({ result: 121, evaluationProfile: 'returns' }), null);
});
test('PPR: metadados não invalidam imagem; dados, referência e aparência invalidam', () => {
  const base = config(), fingerprint = pprRenderFingerprint(base);
  assert.equal(pprRenderFingerprint({ ...base, audit: [{ at: 'agora' }], updatedBy: 'outro', updatedAt: 'depois', renderStatus: 'stale', renderedSlides: [] }), fingerprint);
  const reordered = Object.fromEntries(Object.entries(base).reverse());
  assert.equal(pprRenderFingerprint(reordered), fingerprint);
  for (const mutate of [p => { p.indicators[0].result = 100; }, p => { p.indicators[0].unit = 'PC'; }, p => { p.indicators[0].updatedAt = '2026-11-02'; }, p => { p.indicators[0].performanceBands = [{ percent: 100, label: 'Meta' }]; }, p => { p.theme = 'dark'; }, p => { p.displayMode = 'general'; }, p => { p.indicators[0].referenceDate = '2026-11-02'; }]) {
    const changed = structuredClone(base); mutate(changed);
    assert.notEqual(pprRenderFingerprint(changed), fingerprint);
  }
});
test('PPR: indicador sem dados mantém uma tela; resumo pagina todos os indicadores', () => {
  const ppr = { ...config(), indicators: Array.from({ length: 14 }, (_, i) => ({ id: `i${i}`, name: `Indicador ${i}`, result: i === 0 ? null : i })) };
  const slides = buildPprImageSlides(ppr);
  const summary = slides.filter(s => s.kind === 'summary');
  assert.equal(summary.length, 3);
  assert.deepEqual(summary.flatMap(s => s.indicators.map(i => i.id)), ppr.indicators.map(i => i.id));
  assert.equal(slides.filter(s => s.kind === 'individual').length, 14);
  const html = buildPprSlideHtml(ppr, slides.find(s => s.id === 'ppr-i0'));
  assert.match(html, /Sem dados/);
  assert.doesNotMatch(html, /class="big-value [^"]*">0/);
  assert.match(buildPprSlideHtml(ppr, slides.find(s => s.id === 'ppr-i1')), />1<span>%/);
});
test('PPR: publicações simultâneas serializam e reutilizam a geração já validada', async () => {
  const { store, dataDir } = await makeStore();
  let calls = 0, active = 0, peak = 0;
  const renderFn = fakeRenderer(async () => { calls++; peak = Math.max(peak, ++active); await new Promise(r => setTimeout(r, 15)); active--; });
  const results = await Promise.all(Array.from({ length: 4 }, () => publishPprImages({ store, dataDir, renderFn })));
  assert.equal(calls, 1); assert.equal(peak, 1);
  assert.equal(results.filter(r => r.reused).length, 3);
  const row = await store.read();
  assert.equal(row.payload.untouched, true);
  assert.equal(row.payload.ppr.renderStatus, 'ready');
  assert.equal(await pprImagesExist(dataDir, row.payload.ppr.renderedSlides), true);
});
test('PPR: alteração dos dados durante geração não publica a imagem antiga', async () => {
  const { store, dataDir } = await makeStore();
  const renderFn = fakeRenderer(async () => { await store.update(payload => ({ ...payload, ppr: { ...payload.ppr, title: 'Novo título' } })); });
  await assert.rejects(publishPprImages({ store, dataDir, renderFn }), { code: 'PPR_SOURCE_CHANGED' });
  const row = await store.read();
  assert.equal(row.payload.ppr.title, 'Novo título');
  assert.equal(row.payload.ppr.renderedSlides, undefined);
});
test('PPR: preserva gerações anterior/atual e regenera arquivo ausente ou inválido', async () => {
  const { store, dataDir } = await makeStore();
  let calls = 0;
  const renderFn = fakeRenderer(() => { calls++; });
  await publishPprImages({ store, dataDir, renderFn });
  const first = (await store.read()).payload.ppr.renderedSlides[0];
  await store.update(payload => ({ ...payload, ppr: { ...payload.ppr, title: 'Outro título' } }));
  await publishPprImages({ store, dataDir, renderFn });
  const second = (await store.read()).payload.ppr.renderedSlides[0];
  assert.notEqual(second.imageUrl, first.imageUrl);
  assert.equal((await store.read()).payload.ppr.previousRenderedSlides[0].imageUrl, first.imageUrl);
  assert.equal(await pprImagesExist(dataDir, [first]), true);
  await fs.writeFile(path.join(dataDir, 'imagens', second.objectName), 'arquivo corrompido');
  await publishPprImages({ store, dataDir, renderFn });
  assert.equal(calls, 3);
});
