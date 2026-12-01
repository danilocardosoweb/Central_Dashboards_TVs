// "Sinal de vida" das TVs: cada Roku avisa a cada 60 s que está rodando. Fica em <pastaDados>/presenca/<tv>.json
import fs from 'node:fs/promises';
import path from 'node:path';

const ONLINE_AFTER_SECONDS = 150;
const UNSTABLE_AFTER_SECONDS = 300;

function safeText(value, maxLength = 160) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, maxLength);
}

export function safeStationKey(stationId) {
  return safeText(stationId, 120).replace(/[^a-zA-Z0-9_-]/g, '_');
}

function field(input, name) {
  // O BrightScript envia as chaves em minúsculas; o navegador usa camelCase. Aceita os dois.
  return input?.[name] ?? input?.[name.toLowerCase()];
}

export function normalizeHeartbeat(input = {}, now = new Date()) {
  if (!input || typeof input !== 'object') return null;
  const stationId = safeText(field(input, 'stationId'), 120);
  if (!stationId) return null;
  return {
    stationId,
    stationName: safeText(field(input, 'stationName'), 120),
    areaId: safeText(field(input, 'areaId'), 120),
    selectionKind: safeText(field(input, 'selectionKind'), 24) || 'station',
    installationId: safeText(field(input, 'installationId'), 120),
    sessionId: safeText(field(input, 'sessionId'), 120),
    appVersion: safeText(field(input, 'appVersion'), 32),
    lastExitCode: safeText(field(input, 'lastExitCode'), 120),
    lastExitAt: safeText(field(input, 'lastExitAt'), 64),
    screensaverMinutes: boundedNumber(field(input, 'screensaverMinutes'), 1440),
    keepAwake: field(input, 'keepAwake') === true,
    currentIndex: Math.max(0, Number(field(input, 'currentIndex')) || 0),
    playlistCount: Math.max(0, Number(field(input, 'playlistCount')) || 0),
    currentType: safeText(field(input, 'currentType'), 40),
    currentTitle: safeText(field(input, 'currentTitle'), 160),
    stateRevision: Math.max(0, Number(field(input, 'stateRevision')) || 0),
    stateSource: safeText(field(input, 'stateSource'), 32),
    lastError: safeText(field(input, 'lastError'), 300),
    syncError: safeText(field(input, 'syncError'), 300),
    mediaError: safeText(field(input, 'mediaError'), 300),
    lastMediaFailure: normalizeMediaFailure(field(input, 'lastMediaFailure')),
    imageLoadMs: boundedNumber(field(input, 'imageLoadMs'), 3600000),
    cacheHits: boundedNumber(field(input, 'cacheHits'), 1000000000),
    cacheMisses: boundedNumber(field(input, 'cacheMisses'), 1000000000),
    mediaFailureCount: boundedNumber(field(input, 'mediaFailureCount'), 1000000000),
    visualMode: safeText(field(input, 'visualMode'), 24),
    uptimeSeconds: Math.max(0, Number(field(input, 'uptimeSeconds')) || 0),
    playbackAgeSeconds: Math.max(0, Number(field(input, 'playbackAgeSeconds')) || 0),
    recoveryCount: Math.max(0, Number(field(input, 'recoveryCount')) || 0),
    playerState: safeText(field(input, 'playerState'), 40),
    receivedAt: now.toISOString()
  };
}

function boundedNumber(value, maximum) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(maximum, Math.max(0, Math.floor(number))) : 0;
}

function normalizeMediaFailure(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const id = safeText(field(input, 'id'), 160);
  const message = safeText(field(input, 'message'), 300);
  if (!id && !message) return null;
  return { id, title: safeText(field(input, 'title'), 160), message, at: safeText(field(input, 'at'), 64) };
}

export function classifyPresence(heartbeat, now = new Date()) {
  if (!heartbeat?.receivedAt) return { status: 'offline', ageSeconds: null };
  const ageSeconds = Math.max(0, Math.floor((now.getTime() - Date.parse(heartbeat.receivedAt)) / 1000));
  if (!Number.isFinite(ageSeconds)) return { status: 'offline', ageSeconds: null };
  if (ageSeconds <= ONLINE_AFTER_SECONDS) return { status: 'online', ageSeconds };
  if (ageSeconds <= UNSTABLE_AFTER_SECONDS) return { status: 'unstable', ageSeconds };
  return { status: 'offline', ageSeconds };
}

function normalizeName(value) {
  return safeText(value, 120).toLocaleLowerCase('pt-BR');
}

export function resolveHeartbeatStation(stations, heartbeat) {
  const direct = stations.find(station => String(station.id) === heartbeat.stationId);
  if (direct) return { station: direct, matchedBy: 'id' };
  const wanted = normalizeName(heartbeat.stationName);
  if (!wanted) return { station: null, matchedBy: 'none' };
  const byName = stations.filter(station => normalizeName(station.name) === wanted);
  if (byName.length === 1) return { station: byName[0], matchedBy: 'name' };
  return { station: null, matchedBy: 'none' };
}

export class PresenceStore {
  constructor(dataDir) { this.dir = path.join(dataDir, 'presenca'); }

  file(stationId) { return path.join(this.dir, `${safeStationKey(stationId)}.json`); }

  async save(heartbeat) {
    await fs.mkdir(this.dir, { recursive: true });
    const previous = await this.load(heartbeat.stationId);
    const failures = Array.isArray(previous?.mediaFailures) ? previous.mediaFailures.slice(0, 30) : [];
    const latest = heartbeat.lastMediaFailure;
    if (latest && JSON.stringify(latest) !== JSON.stringify(previous?.lastMediaFailure)) {
      failures.unshift({ ...latest, receivedAt: heartbeat.receivedAt, sessionId: heartbeat.sessionId });
    }
    const saved = { ...heartbeat, mediaFailures: failures.slice(0, 30) };
    const target = this.file(heartbeat.stationId);
    const tmp = `${target}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(saved), 'utf8');
    await fs.rename(tmp, target);
  }

  async load(stationId) {
    try {
      return JSON.parse(await fs.readFile(this.file(stationId), 'utf8'));
    } catch {
      return null;
    }
  }
}

export async function handleHeartbeat(store, presence, body) {
  const row = await store.read();
  const stations = Array.isArray(row?.payload?.stations) && row.payload.stations.length
    ? row.payload.stations
    : [{ id: 'station-default', name: 'Esta TV', areaId: 'geral' }];
  const heartbeat = normalizeHeartbeat(body);
  if (!heartbeat) return { status: 400, body: { ok: false, error: 'Sinal da TV inválido.' } };
  const match = resolveHeartbeatStation(stations, heartbeat);
  if (!match.station && !heartbeat.stationId.startsWith('area-')) {
    return { status: 409, body: { ok: false, error: 'Estação não reconhecida. No Roku, abra Opções e escolha esta TV novamente.' } };
  }
  const resolved = match.station
    ? { ...heartbeat, reportedStationId: heartbeat.stationId, stationId: String(match.station.id), stationName: String(match.station.name || heartbeat.stationName),
        areaId: String(match.station.areaId || heartbeat.areaId), matchedBy: match.matchedBy }
    : heartbeat;
  await presence.save(resolved);
  return { status: 200, body: { ok: true, receivedAt: resolved.receivedAt, stationId: resolved.stationId, matchedBy: match.matchedBy } };
}

export async function presenceSummary(store, presence, now = new Date()) {
  const row = await store.read();
  const stations = Array.isArray(row?.payload?.stations) && row.payload.stations.length
    ? row.payload.stations
    : [{ id: 'station-default', name: 'Esta TV', areaId: 'geral' }];
  const rows = await Promise.all(stations.map(async station => {
    const heartbeat = await presence.load(station.id);
    return { id: String(station.id), name: String(station.name || 'TV'), areaId: String(station.areaId || 'geral'), localIp: String(station.localIp || ''), ...classifyPresence(heartbeat, now), heartbeat };
  }));
  const counts = rows.reduce((acc, r) => { acc[r.status] += 1; return acc; }, { online: 0, unstable: 0, offline: 0 });
  return { ok: true, serverTime: now.toISOString(), counts, stations: rows };
}
