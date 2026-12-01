// Publica gerações completas. Chamadas simultâneas para a mesma Central entram numa fila.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { pprRenderFingerprint, renderPprImages } from './ppr-images.mjs';
import { log } from './util.mjs';

const publicationQueues = new WeakMap();
export const validPprSlides = value => (Array.isArray(value) ? value : [])
  .filter(item => /^\/imagens\/ppr\/rev-[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.png$/.test(String(item?.imageUrl || '')))
  .filter(item => String(item?.objectName || '') === String(item.imageUrl).replace('/imagens/', ''));

export async function pprImagesExist(dataDir, slides) {
  const valid = validPprSlides(slides);
  if (!valid.length || valid.length !== slides?.length) return false;
  for (const slide of valid) {
    const full = path.resolve(dataDir, 'imagens', slide.objectName);
    const root = path.resolve(dataDir, 'imagens', 'ppr');
    if (!full.startsWith(root + path.sep)) return false;
    try {
      const file = await fs.open(full, 'r');
      try {
        const buffer = Buffer.alloc(8);
        const { bytesRead } = await file.read(buffer, 0, 8, 0);
        if (bytesRead !== 8 || !buffer.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return false;
      } finally { await file.close(); }
      const dimensions = await sharp(full).metadata();
      if (dimensions.width !== 1920 || dimensions.height !== 1080 || dimensions.format !== 'png') return false;
    } catch { return false; }
  }
  return true;
}

export function publishPprImages(options) {
  const prior = publicationQueues.get(options.store) || Promise.resolve();
  const job = prior.catch(() => {}).then(() => publishOne(options));
  const tail = job.catch(() => {});
  publicationQueues.set(options.store, tail);
  tail.finally(() => { if (publicationQueues.get(options.store) === tail) publicationQueues.delete(options.store); });
  return job;
}

async function publishOne({ store, dataDir, renderFn = renderPprImages }) {
  const source = await store.read();
  if (!source) throw new Error('A configuração central ainda não foi criada.');
  const ppr = source.payload?.ppr;
  if (!ppr?.enabled) return { ok: true, skipped: true, slides: 0 };
  const sourceFingerprint = pprRenderFingerprint(ppr);
  const previous = validPprSlides(ppr.renderedSlides);
  if (ppr.renderVersion === sourceFingerprint && await pprImagesExist(dataDir, previous)) {
    // Metadata-only edits need no browser work, but clear the stale flag safely.
    if (ppr.renderStatus !== 'ready' || ppr.renderSourceUpdatedAt !== ppr.updatedAt) {
      await store.update(payload => pprRenderFingerprint(payload?.ppr) === sourceFingerprint
        ? { ...payload, ppr: { ...payload.ppr, renderStatus: 'ready', renderError: null, renderSourceUpdatedAt: payload.ppr.updatedAt || '' } } : null);
    }
    return { ok: true, skipped: false, reused: true, slides: previous.length };
  }
  log('ppr', 'Gerando as imagens do PPR...');
  const rendered = await renderFn({ dataDir, ppr, sourceRevision: source.revision });
  if (rendered.fingerprint !== sourceFingerprint || !await pprImagesExist(dataDir, rendered.slides)) {
    throw new Error('As imagens geradas não passaram pela validação de publicação.');
  }
  const result = await store.update(payload => {
    if (!payload?.ppr?.enabled || pprRenderFingerprint(payload.ppr) !== sourceFingerprint) {
      throw Object.assign(new Error('O PPR foi alterado durante a geração. A versão atual foi preservada.'), { code: 'PPR_SOURCE_CHANGED' });
    }
    return {
      ...payload,
      ppr: {
        ...payload.ppr, previousRenderedSlides: previous, renderedSlides: rendered.slides,
        renderedAt: rendered.generatedAt, renderSourceUpdatedAt: payload.ppr.updatedAt || '',
        renderVersion: rendered.fingerprint, renderGeneration: rendered.generation, renderStatus: 'ready', renderError: null
      }
    };
  });
  // Do not delete older generations here: an offline TV may still reference one.
  // Retention/cleanup must be an explicit maintenance operation, not a publication side effect.
  log('ppr', `${rendered.slides.length} imagem(ns) publicada(s) na revisão ${result.row.revision}.`);
  return { ok: true, skipped: false, reused: false, slides: rendered.slides.length };
}
