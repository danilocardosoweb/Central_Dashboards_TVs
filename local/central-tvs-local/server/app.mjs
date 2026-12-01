// Servidor da Central local: entrega a Central web, a API que as TVs e a Central usam, e os arquivos (imagens, avisos).
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';

import { captureNext, requestFullCapture, runCaptureQueue } from './capture.mjs';
import { lanAddress, loadConfig, publicOrigin, PROJECT_ROOT } from './config.mjs';
import { publishPprImages } from './ppr.mjs';
import { pprRenderFingerprint } from './ppr-images.mjs';
import { absolutizeLocalUrls, StateStore } from './store.mjs';
import { handleHeartbeat, PresenceStore, presenceSummary } from './tv-status.mjs';
import { conciseError, log, MIME, newId, UPLOAD_TYPES } from './util.mjs';
import { handleUsinagemProxy } from './usinagem-proxy.mjs';

const MAX_JSON_BYTES = 9 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const WEB_ROOT = path.join(PROJECT_ROOT, 'web');
const VERSION = 'central-local-1';

function send(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store, max-age=0',
    'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, X-Central-Trace-Id, Authorization',
    'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS', 'Access-Control-Expose-Headers': 'X-Central-State-Revision', ...headers
  });
  response.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function readBody(request, limit = MAX_JSON_BYTES) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Conteúdo grande demais.'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(request) {
  const raw = (await readBody(request)).toString('utf8');
  if (!raw.trim()) return {};
  try { return JSON.parse(raw); } catch { throw Object.assign(new Error('JSON inválido.'), { status: 400 }); }
}

function insideFolder(root, requested) {
  const full = path.resolve(root, '.' + path.posix.normalize('/' + requested));
  return full === root || full.startsWith(root + path.sep) ? full : null;
}

async function serveFile(request, response, fullPath, { cache = 'no-cache' } = {}) {
  let stat;
  try { stat = await fsp.stat(fullPath); } catch { return send(response, 404, { ok: false, error: 'Arquivo não encontrado.' }); }
  if (stat.isDirectory()) return send(response, 404, { ok: false, error: 'Arquivo não encontrado.' });
  const ext = path.extname(fullPath).toLowerCase();
  const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': cache, 'Access-Control-Allow-Origin': '*', 'Last-Modified': stat.mtime.toUTCString() };
  headers['Accept-Ranges'] = 'bytes';
  // Roku requests MP4 sections while buffering and seeking; do not send the full file.
  if (request.headers.range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
    let start = match?.[1] ? Number(match[1]) : 0;
    let end = match?.[2] ? Number(match[2]) : stat.size - 1;
    if (match && !match[1] && match[2]) {
      start = Math.max(0, stat.size - Number(match[2]));
      end = stat.size - 1;
    }
    if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= stat.size) {
      response.writeHead(416, { ...headers, 'Content-Range': `bytes */${stat.size}` });
      return response.end();
    }
    end = Math.min(end, stat.size - 1);
    response.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': end - start + 1 });
    if (request.method === 'HEAD') return response.end();
    const stream = fs.createReadStream(fullPath, { start, end });
    response.on('close', () => stream.destroy());
    stream.on('error', () => response.destroy());
    return stream.pipe(response);
  }
  if (request.headers['if-modified-since'] && Date.parse(request.headers['if-modified-since']) >= Math.floor(stat.mtimeMs / 1000) * 1000 && cache !== 'no-store') {
    response.writeHead(304, headers);
    return response.end();
  }
  const compressible = ['.html', '.js', '.mjs', '.css', '.json', '.svg'].includes(ext) && stat.size > 2048 && /\bgzip\b/.test(request.headers['accept-encoding'] || '');
  if (request.method === 'HEAD') { response.writeHead(200, { ...headers, 'Content-Length': stat.size }); return response.end(); }
  if (compressible) {
    response.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
    return fs.createReadStream(fullPath).pipe(zlib.createGzip()).pipe(response);
  }
  response.writeHead(200, { ...headers, 'Content-Length': stat.size });
  fs.createReadStream(fullPath).pipe(response);
}

export function createCentral(config = loadConfig(), { pprPublisher = publishPprImages, pprDelayMs = 500 } = {}) {
  const dataDir = config.pastaDadosAbsoluta;
  const store = new StateStore(dataDir);
  const presence = new PresenceStore(dataDir);
  let captureRunning = false;
  let pprTimer = null;
  let pprJob = null;
  let closing = false;

  function needsPprImages(ppr) {
    return Boolean(ppr?.enabled && (ppr.renderStatus !== 'ready' ||
      ppr.renderVersion !== pprRenderFingerprint(ppr)));
  }

  function schedulePprImages() {
    if (closing) return;
    clearTimeout(pprTimer);
    pprTimer = setTimeout(() => {
      pprTimer = null;
      void refreshPprImages().catch(error => log('ppr', conciseError(error)));
    }, pprDelayMs);
    pprTimer.unref?.();
  }

  async function refreshPprImages() {
    if (closing || pprJob) return;
    const row = await store.read();
    if (!needsPprImages(row?.payload?.ppr)) return;
    const fingerprint = pprRenderFingerprint(row.payload.ppr);
    pprJob = (async () => {
      try {
        await pprPublisher({ store, dataDir });
      } catch (error) {
        log('ppr', `Não foi possível atualizar as imagens: ${conciseError(error)}`);
        await store.update(payload => {
          if (!payload.ppr?.enabled || pprRenderFingerprint(payload.ppr) !== fingerprint) return null;
          return { ...payload, ppr: { ...payload.ppr, renderStatus: 'error', renderError: conciseError(error) } };
        });
      } finally {
        pprJob = null;
        const latest = await store.read();
        // A save during rendering must generate the newest values, not publish the old job.
        if (!closing && latest?.payload?.ppr?.enabled &&
            pprRenderFingerprint(latest.payload.ppr) !== fingerprint) schedulePprImages();
      }
    })();
    await pprJob;
  }

  const ownOrigins = () => [`http://127.0.0.1:${config.porta}`, `http://localhost:${config.porta}`, `http://${lanAddress()}:${config.porta}`, config.enderecoPublico].filter(Boolean);
  const stateResponse = (row, request, extra = {}) => ({
    ...row, payload: absolutizeLocalUrls(row.payload, publicOrigin(config, request)), ...extra,
    source: 'arquivo-local', service: 'central-dashboards-state', version: VERSION
  });

  async function handleState(request, response) {
    if (request.method === 'GET') {
      const row = await store.read();
      if (!row) return send(response, 404, { ok: false, missing: true, source: 'empty', message: 'O estado central ainda não foi criado.' });
      return send(response, 200, stateResponse(row, request), { 'X-Central-State-Revision': String(row.revision) });
    }
    if (request.method === 'PUT') {
      const body = await readJson(request);
      if (!body.payload || typeof body.payload !== 'object') return send(response, 400, { ok: false, error: 'Payload inválido.' });
      const result = await store.update(() => body.payload, { expectedRevision: body.expectedRevision, updatedAt: body.updatedAt });
      if (result.conflict) return send(response, 409, { ok: false, conflict: true, row: stateResponse(result.row, request), error: 'A configuração mudou em outro dispositivo.' });
      if (needsPprImages(result.row.payload?.ppr)) schedulePprImages();
      return send(response, 200, stateResponse(result.row, request, { ok: true }), { 'X-Central-State-Revision': String(result.row.revision) });
    }
    if (request.method === 'POST') {
      const body = await readJson(request);
      if (body.action === 'capture-next') {
        const result = await captureNext({ store, config, dataDir, ownOrigins: ownOrigins() });
        return send(response, 200, result);
      }
      if (body.action === 'capture-ppr') {
        const result = await pprPublisher({ store, dataDir });
        return send(response, 200, result);
      }
      if (body.action === 'alert-event') {
        const event = normalizeAlertEvent(body.event);
        if (!event) return send(response, 400, { ok: false, error: 'Evento de alerta inválido.' });
        const result = await store.update(payload => {
          const history = Array.isArray(payload?.alertHistory) ? [...payload.alertHistory] : [];
          if (!history.some(item => item?.eventId === event.eventId)) history.unshift(event);
          return { ...(payload || {}), alertHistory: history.slice(0, 300) };
        });
        return send(response, 200, { ok: true, revision: result.row.revision, eventId: event.eventId });
      }
      return send(response, 400, { ok: false, error: 'Ação desconhecida.' });
    }
    response.setHeader('Allow', 'GET, PUT, POST, OPTIONS');
    return send(response, 405, { ok: false, error: 'Método não permitido.' });
  }

  async function handleMedia(request, response, url) {
    if (url.pathname === '/api/media-config') return send(response, 200, { enabled: true, local: true });
    if (url.pathname === '/api/media-upload' && request.method === 'POST') {
      const body = await readJson(request);
      const extension = UPLOAD_TYPES.get(String(body.mimeType || ''));
      const size = Number(body.size);
      if (!extension || !Number.isInteger(size) || size < 1 || size > MAX_UPLOAD_BYTES) {
        return send(response, 400, { error: 'Arquivo incompatível ou acima de 50 MB.' });
      }
      const name = `${newId()}.${extension}`;
      const origin = publicOrigin(config, request);
      return send(response, 200, { ok: true, uploadUrl: `${origin}/api/media-put/${name}`, readUrl: `${origin}/avisos/${name}`, expiresAt: new Date(Date.now() + 15 * 60000).toISOString() });
    }
    const put = url.pathname.match(/^\/api\/media-put\/([0-9a-f-]{36}\.(?:png|jpg|webp|gif|bmp|mp4|pdf))$/);
    if (put && request.method === 'PUT') {
      const data = await readBody(request, MAX_UPLOAD_BYTES);
      if (!data.length) return send(response, 400, { error: 'Arquivo vazio.' });
      const folder = path.join(dataDir, 'avisos');
      await fsp.mkdir(folder, { recursive: true });
      await fsp.writeFile(path.join(folder, put[1]), data);
      return send(response, 200, { ok: true });
    }
    return send(response, 404, { error: 'Rota de mídia desconhecida.' });
  }

  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
      const route = url.pathname;
      if (request.method === 'OPTIONS') return send(response, 204, '');

      if (route === '/api/state') return await handleState(request, response);
      if (route === '/api/tv-status') {
        if (request.method === 'POST') {
          const out = await handleHeartbeat(store, presence, await readJson(request));
          return send(response, out.status, out.body);
        }
        if (request.method === 'GET') return send(response, 200, await presenceSummary(store, presence));
        return send(response, 405, { ok: false, error: 'Método não permitido.' });
      }
      if (route.startsWith('/api/media')) return await handleMedia(request, response, url);
      if (route === '/api/supabase-config') return send(response, 200, { configured: false, error: 'Esta Central é local: os avisos ficam na pasta de dados do servidor.' });
      if (route.startsWith('/api/usinagem-tv/')) return await handleUsinagemProxy(request,response,url,send);
      if (route === '/api/usinagem-config') return send(response, 200, { configured: true, dedicated: true, dashboardUrl: '/api/usinagem-tv/dashboard' });
      if (route === '/api/diagnostics' || route === '/health') {
        const row = await store.read().catch(() => null);
        return send(response, 200, { ok: true, service: VERSION, revision: row?.revision ?? 0, dataDir, serverTime: new Date().toISOString(), captureRunning });
      }
      if (route === '/emergency.json') {
        const row = await store.read();
        return row ? send(response, 200, stateResponse(row, request)) : send(response, 404, { ok: false });
      }
      if (route.startsWith('/imagens/') || route.startsWith('/avisos/')) {
        const full = insideFolder(path.join(dataDir, route.startsWith('/imagens/') ? 'imagens' : 'avisos'), route.replace(/^\/(imagens|avisos)\//, ''));
        if (!full) return send(response, 400, { ok: false, error: 'Caminho inválido.' });
        return await serveFile(request, response, full, { cache: route.startsWith('/avisos/') ? 'public, max-age=86400' : 'no-cache' });
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') return send(response, 405, { ok: false, error: 'Método não permitido.' });
      const requested = route === '/' ? 'index.html' : route.slice(1);
      const full = insideFolder(WEB_ROOT, requested);
      if (!full) return send(response, 400, { ok: false, error: 'Caminho inválido.' });
      return await serveFile(request, response, full);
    } catch (error) {
      const status = Number(error?.status) || 500;
      if (status >= 500) log('erro', `${request.method} ${request.url}: ${conciseError(error)}`);
      if (!response.headersSent) send(response, status, { ok: false, error: conciseError(error) });
      else response.end();
    }
  });

  let timer = null;
  async function scheduledCapture() {
    if (captureRunning) return;
    captureRunning = true;
    try {
      const queued = await requestFullCapture(store, 'Agendamento automático');
      if (queued) {
        log('captura', `Atualização automática: ${queued} dashboard(s).`);
        const summary = await runCaptureQueue({ store, config, dataDir, ownOrigins: ownOrigins() });
        log('captura', `Atualização concluída: ${summary.successes} ok, ${summary.failures} com falha.`);
      }
    } catch (error) {
      log('captura', `Falha na atualização automática: ${conciseError(error)}`);
    } finally {
      captureRunning = false;
    }
  }

  return {
    server, store, presence, config, dataDir,
    async listen() {
      await fsp.mkdir(dataDir, { recursive: true });
      await new Promise((resolve, reject) => { server.once('error', reject); server.listen(config.porta, '0.0.0.0', resolve); });
      const minutes = Number(config.captura?.intervaloAutomaticoMinutos) || 0;
      if (minutes > 0) timer = setInterval(scheduledCapture, minutes * 60000);
      schedulePprImages();
      return server.address().port;
    },
    async close() {
      closing = true;
      clearTimeout(pprTimer);
      if (timer) clearInterval(timer);
      if (pprJob) await pprJob;
      await new Promise(resolve => server.close(resolve));
    },
    scheduledCapture, refreshPprImages
  };
}

export function normalizeAlertEvent(input = {}, nowDate = new Date()) {
  if (!input || typeof input !== 'object') return null;
  const clean = (value, max = 120) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
  const types = new Set(['displayed', 'completed', 'error']);
  const event = {
    eventId: clean(input.eventId, 180), alertId: clean(input.alertId, 180), title: clean(input.title), priority: clean(input.priority, 20) || 'normal',
    type: types.has(input.type) ? input.type : 'displayed', stationId: clean(input.stationId), stationName: clean(input.stationName),
    areaId: clean(input.areaId), occurredAt: nowDate.toISOString()
  };
  return event.eventId && event.alertId && event.stationId ? event : null;
}
