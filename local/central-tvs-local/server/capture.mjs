// Captura dos dashboards (Power BI -> imagem 1920x1080) feita aqui, no PC servidor, e gravada em <pastaDados>/imagens/dashboards/
// Reaproveita a lógica de captura da versão online (zoom, recorte da área do relatório, ajuste para 1920x1080).
import fs from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { launchBrowser } from './browser.mjs';
import { claimNextCapture, completeCapture, createCaptureRequest } from './capture-queue.mjs';
import { conciseError, log, now, safeName } from './util.mjs';

export function captureSettings(config) {
  const c = config.captura || {};
  const height = Number(c.altura) || 1080;
  const bottom = Math.max(0, Number(c.margemInferiorPowerBi) || 0);
  return {
    outputWidth: Number(c.largura) || 1920,
    outputHeight: height,
    browserHeight: height + bottom,
    headless: c.ocultarNavegador !== false,
    settleMs: Number(c.esperaAposCarregarMs) || 18000,
    powerBiZoom: Number(c.zoomPowerBi) || 89,
    navigationTimeoutMs: Number(c.tempoLimiteNavegacaoMs) || 120000,
    detectionTimeoutMs: Number(c.tempoLimiteDeteccaoMs) || 45000,
    trimWhitespace: true
  };
}

/** Só captura links HTTPS do Power BI e telas próprias desta Central (ex.: /dashboards/usinagem.html). */
export function normalizeDashboardUrl(dashboard, ownOrigins = []) {
  const source = String(dashboard?.combined || dashboard?.public || dashboard?.url || '').trim();
  if (!source) return '';
  let parsed;
  try { parsed = new URL(source); } catch { return ''; }
  const isOwnScreen = dashboard?.type === 'usinagem-screen' && parsed.pathname === '/dashboards/usinagem.html'
    && (ownOrigins.length === 0 || ownOrigins.includes(parsed.origin));
  if (isOwnScreen) return parsed.toString();
  if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('powerbi.com')) return '';
  if (dashboard?.pageName && !parsed.searchParams.has('pageName')) parsed.searchParams.set('pageName', String(dashboard.pageName));
  return parsed.toString();
}

export function isCapturable(dashboard) {
  return dashboard?.id != null && (/powerbi\.com/i.test(String(dashboard.combined || dashboard.public || dashboard.url || '')) || dashboard.type === 'usinagem-screen');
}

/** Três nomes alternados por dashboard: a TV nunca reaproveita a imagem antiga e a pasta não cresce sem parar. */
export function captureFile(capture) {
  const capturedAt = Date.parse(String(capture?.capturedAt || '')) || Date.now();
  const slot = Math.floor(capturedAt / 60000) % 3;
  return { folder: safeName(capture?.id, 'dashboard'), name: `slot-${slot}.png` };
}

export function mergeCaptureResults(payload, results) {
  const source = payload && typeof payload === 'object' ? payload : {};
  const byId = new Map(results.map(r => [String(r.id), r]));
  return {
    ...source,
    urls: (Array.isArray(source.urls) ? source.urls : []).map(dashboard => {
      const r = byId.get(String(dashboard.id));
      if (!r) return dashboard;
      if (r.ok) {
        return { ...dashboard, rokuImageUrl: r.publicUrl, rokuCapturedAt: r.capturedAt, rokuCaptureAttemptedAt: r.capturedAt, rokuCaptureStatus: 'ok', rokuCaptureError: null };
      }
      return { ...dashboard, rokuCaptureStatus: 'error', rokuCaptureError: r.error, rokuCaptureAttemptedAt: r.capturedAt };
    })
  };
}

async function waitForPowerBi(page, settings) {
  let detected = false;
  try {
    await page.waitForFunction(() => {
      const text = document.body?.innerText || '';
      const surface = Boolean(document.querySelector('iframe, canvas, svg, [class*="visualContainer"], [class*="visual-container"]'));
      return surface || /Microsoft Power BI|1 de \d+|Resumo|Produção|Dashboard/i.test(text);
    }, { timeout: settings.detectionTimeoutMs });
    detected = true;
  } catch { detected = false; }
  await page.waitForTimeout(settings.settleMs);
  return detected;
}

async function preparePageForCapture(page, settings) {
  try {
    const zoomButton = page.locator('button.zoomValue').first();
    await zoomButton.waitFor({ state: 'attached', timeout: 5000 });
    await zoomButton.evaluate(el => el.click());
    const customRadio = page.locator('input[type="radio"][value="custom"]').first();
    await customRadio.waitFor({ state: 'attached', timeout: 3000 });
    await customRadio.evaluate(el => el.click());
    const customInput = page.locator('input[aria-label*="zoom personalizado"], input[aria-label*="Custom zoom"]').first();
    await customInput.waitFor({ state: 'attached', timeout: 3000 });
    await customInput.evaluate((el, zoom) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, String(zoom));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, settings.powerBiZoom);
    await page.getByRole('button', { name: /Aplicar|Apply/i, exact: true }).first().evaluate(el => el.click());
    await page.waitForTimeout(5000);
  } catch {
    await page.keyboard.press('Escape').catch(() => {});
  }
  const css = '[class*="loadingSpinner"], [class*="loading-spinner"] { opacity: 0 !important; }';
  for (const frame of page.frames()) await frame.addStyleTag({ content: css }).catch(() => {});
}

export async function captureDashboardImage(page, dashboard, settings, ownOrigins = []) {
  const capturedAt = now();
  const captureUrl = normalizeDashboardUrl(dashboard, ownOrigins);
  if (!captureUrl) {
    return { id: dashboard.id, name: dashboard.name, ok: false, capturedAt, error: 'O dashboard não possui um link HTTPS válido do Power BI.' };
  }
  try {
    await page.goto(captureUrl, { waitUntil: 'domcontentloaded', timeout: settings.navigationTimeoutMs });
    const ownScreen = dashboard?.type === 'usinagem-screen';
    if (ownScreen) {
      await page.waitForFunction(() => ['ready', 'empty', 'unconfigured', 'error'].includes(document.documentElement.dataset.usinagemState), null, { timeout: settings.detectionTimeoutMs });
      const state = await page.evaluate(() => document.documentElement.dataset.usinagemState);
      if (state !== 'ready') throw new Error('A tela da Usinagem não possui dados válidos. Configure a fonte e confira o período antes de publicar.');
    }
    const detected = ownScreen || await waitForPowerBi(page, settings);
    if (!ownScreen) await preparePageForCapture(page, settings);
    await page.waitForTimeout(ownScreen ? 1200 : 1000);
    const area = ownScreen ? null : page.locator('.displayArea').first();
    const hasArea = area && (await area.count()) > 0 && (await area.isVisible());
    const box = hasArea ? await area.boundingBox() : null;
    const raw = hasArea && box ? await page.screenshot({ type: 'png', clip: box }) : await page.screenshot({ type: 'png', fullPage: false });
    let pipeline = sharp(raw);
    if (!hasArea || !box) {
      pipeline = pipeline.extract({ left: 0, top: 0, width: settings.outputWidth, height: settings.outputHeight });
      if (settings.trimWhitespace) pipeline = pipeline.trim({ background: '#ffffff', threshold: 18 });
    }
    const image = await pipeline.resize(settings.outputWidth, settings.outputHeight, { fit: 'fill' }).png({ compressionLevel: 8, adaptiveFiltering: true }).toBuffer();
    return { id: dashboard.id, name: dashboard.name, ok: true, capturedAt, captureUrl, reportDetected: detected, image };
  } catch (error) {
    return { id: dashboard.id, name: dashboard.name, ok: false, capturedAt, captureUrl, error: conciseError(error) };
  }
}

async function withBrowser(settings, fn) {
  const browser = await launchBrowser({ headless: settings.headless });
  const context = await browser.newContext({
    viewport: { width: settings.outputWidth, height: settings.browserHeight }, deviceScaleFactor: 1,
    locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', colorScheme: 'light', reducedMotion: 'reduce'
  });
  try {
    const page = await context.newPage();
    try { return await fn(page); } finally { await page.close().catch(() => {}); }
  } finally {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
  }
}

/**
 * Captura UM dashboard da fila (mesmo protocolo da versão online: a Central chama "capture-next" até a fila acabar).
 * `ownOrigins`: endereços desta Central (para permitir a tela própria da Usinagem).
 */
export async function captureNext({ store, config, dataDir, ownOrigins = [], captureFn = captureDashboardImage }) {
  let claim = null;
  await store.update(payload => {
    claim = claimNextCapture(payload, { now: now() });
    if (!claim.claimed && (claim.reason === 'idle' || claim.reason === 'busy')) return null;
    if (!claim.claimed) return claim.payload;
    const id = claim.dashboardId;
    return {
      ...claim.payload,
      urls: (Array.isArray(claim.payload.urls) ? claim.payload.urls : []).map(d => String(d.id) === id ? { ...d, rokuCaptureStatus: 'processing', rokuCaptureError: null, rokuCaptureAttemptedAt: now() } : d)
    };
  });
  if (!claim.claimed) return { ok: true, skipped: true, reason: claim.reason, dashboardId: claim.dashboardId || null };

  const row = await store.read();
  const dashboard = (row?.payload?.urls || []).find(d => String(d.id) === claim.dashboardId);
  const settings = captureSettings(config);
  let result;
  if (!dashboard) {
    result = { id: claim.dashboardId, ok: false, capturedAt: now(), error: 'O dashboard foi removido da Central.' };
  } else {
    log('captura', `Abrindo: ${dashboard.name || dashboard.id}`);
    result = await withBrowser(settings, page => captureFn(page, dashboard, settings, ownOrigins))
      .catch(error => ({ id: dashboard.id, name: dashboard.name, ok: false, capturedAt: now(), error: conciseError(error) }));
    if (result.ok) {
      try {
        const where = captureFile(result);
        const folder = path.join(dataDir, 'imagens', 'dashboards', where.folder);
        await fs.mkdir(folder, { recursive: true });
        // Publish only complete PNGs: the TV may read this slot during a refresh.
        const target = path.join(folder, where.name);
        const temporary = `${target}.${process.pid}.${Date.now()}.tmp`;
        try {
          await fs.writeFile(temporary, result.image);
          await fs.rename(temporary, target);
        } finally {
          await fs.rm(temporary, { force: true });
        }
        result.publicUrl = `/imagens/dashboards/${where.folder}/${where.name}?v=${Date.parse(result.capturedAt) || Date.now()}`;
      } catch (error) {
        result = { ...result, ok: false, error: `Não foi possível gravar a imagem: ${conciseError(error)}` };
      }
    }
    log('captura', result.ok ? `OK: ${dashboard.name || dashboard.id}${result.reportDetected ? '' : ' (carregamento não confirmado)'}` : `ERRO: ${dashboard.name || dashboard.id} - ${result.error}`);
  }
  const { image, ...serializable } = result;
  await store.update(payload => completeCapture(mergeCaptureResults(payload, [serializable]), claim.dashboardId, serializable));
  return {
    ok: serializable.ok, successes: serializable.ok ? 1 : 0, failures: serializable.ok ? 0 : 1,
    dashboards: [{ id: serializable.id, name: serializable.name, ok: serializable.ok, capturedAt: serializable.capturedAt, error: serializable.error }]
  };
}

/** Cria a fila com todos os dashboards capturáveis (equivale ao botão "Atualizar agora"). */
export async function requestFullCapture(store, requestedBy = 'Central local') {
  let queued = 0;
  await store.update(payload => {
    const dashboards = (Array.isArray(payload?.urls) ? payload.urls : []).filter(isCapturable);
    queued = dashboards.length;
    return createCaptureRequest(payload, { dashboards, requestedBy, requestId: `capture-${Date.now()}` });
  });
  return queued;
}

/** Roda a fila inteira, um dashboard por vez, até acabar. Usado pelo agendamento automático e pelo comando "capturar". */
export async function runCaptureQueue(args) {
  const summary = { successes: 0, failures: 0 };
  for (let guard = 0; guard < 500; guard += 1) {
    const result = await captureNext(args);
    if (result.skipped) {
      if (result.reason === 'busy') await new Promise(resolve => setTimeout(resolve, 2000));
      if (result.reason !== 'busy') break;
      continue;
    }
    summary.successes += result.successes || 0;
    summary.failures += result.failures || 0;
  }
  return summary;
}
