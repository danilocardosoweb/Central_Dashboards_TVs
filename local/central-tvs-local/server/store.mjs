// Armazenamento do estado central em arquivo (substitui o Supabase Storage).
// Arquivo principal: <pastaDados>/estado/central.json  ·  backups: <pastaDados>/estado/backups/
import fs from 'node:fs/promises';
import path from 'node:path';

import { now } from './util.mjs';

const ROW_ID = 'central';
const BACKUP_EVERY_MS = 5 * 60 * 1000;
const BACKUPS_TO_KEEP = 80;

export function normalizeStateRow(value) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    id: String(source.id || ROW_ID),
    payload: source.payload && typeof source.payload === 'object' ? source.payload : {},
    revision: Number(source.revision) || 0,
    updated_at: source.updated_at || source.updatedAt || null
  };
}

/** Guarda os links dos arquivos locais sem o endereço da máquina (assim o IP pode mudar sem quebrar nada). */
export function relativizeLocalUrls(payload) {
  const text = JSON.stringify(payload);
  return JSON.parse(text.replace(/"https?:\/\/[^"\/]+(?=\/(?:imagens|avisos)\/)/g, '"'));
}

/** Entrega os links dos arquivos locais já completos, com o endereço pelo qual o cliente chegou aqui. */
export function absolutizeLocalUrls(payload, origin) {
  if (!origin) return payload;
  const text = JSON.stringify(payload);
  return JSON.parse(text.replace(/"(\/(?:imagens|avisos)\/)/g, `"${origin}$1`));
}

export class StateStore {
  constructor(dataDir) {
    this.dir = path.join(dataDir, 'estado');
    this.file = path.join(this.dir, 'central.json');
    this.backups = path.join(this.dir, 'backups');
    this.chain = Promise.resolve();
    this.lastBackupAt = 0;
  }

  async read() {
    try {
      const raw = await fs.readFile(this.file, 'utf8');
      return normalizeStateRow(JSON.parse(raw));
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw new Error(`Não foi possível ler o estado (${this.file}): ${error.message}`);
    }
  }

  /**
   * Atualiza o estado com segurança (uma gravação de cada vez, troca atômica do arquivo, revisão +1).
   * buildPayload(payloadAtual, linhaAtual) devolve o novo payload, ou null para não gravar nada.
   * Se expectedRevision for informado e estiver desatualizado, devolve { conflict: true }.
   */
  update(buildPayload, options = {}) {
    const run = async () => {
      const current = (await this.read()) || normalizeStateRow({});
      const expected = options.expectedRevision;
      if (expected !== undefined && expected !== null && Number(expected) !== Number(current.revision)) {
        return { row: current, updated: false, conflict: true };
      }
      const payload = buildPayload(current.payload, current);
      if (!payload) return { row: current, updated: false, conflict: false };
      const row = {
        id: ROW_ID,
        payload: relativizeLocalUrls(payload),
        revision: Number(current.revision) + 1,
        updated_at: options.updatedAt || now()
      };
      await this.#write(row, current);
      return { row, updated: true, conflict: false };
    };
    const result = this.chain.then(run, run);
    this.chain = result.then(() => undefined, () => undefined);
    return result;
  }

  async #write(row, previous) {
    await fs.mkdir(this.dir, { recursive: true });
    if (previous.revision > 0 && Date.now() - this.lastBackupAt > BACKUP_EVERY_MS) {
      await this.#backup(previous).catch(() => {});
    }
    const tmp = `${this.file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(row), 'utf8');
    await fs.rename(tmp, this.file);
  }

  async #backup(previous) {
    await fs.mkdir(this.backups, { recursive: true });
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
    await fs.writeFile(path.join(this.backups, `central-${stamp}-rev${previous.revision}.json`), JSON.stringify(previous), 'utf8');
    this.lastBackupAt = Date.now();
    const names = (await fs.readdir(this.backups)).filter(n => n.startsWith('central-')).sort();
    for (const old of names.slice(0, Math.max(0, names.length - BACKUPS_TO_KEEP))) {
      await fs.unlink(path.join(this.backups, old)).catch(() => {});
    }
  }

  /** Substitui o estado inteiro (importação). Mantém o arquivo anterior como backup. */
  async replaceWith(payload) {
    return this.update(() => payload, {});
  }
}
