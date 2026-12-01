// Comandos de manutenção:  node server/cli.mjs capturar | ppr | importar <arquivo.json>
import fs from 'node:fs/promises';

import { requestFullCapture, runCaptureQueue } from './capture.mjs';
import { loadConfig } from './config.mjs';
import { publishPprImages } from './ppr.mjs';
import { StateStore } from './store.mjs';
import { conciseError, log } from './util.mjs';

const config = loadConfig();
const dataDir = config.pastaDadosAbsoluta;
const store = new StateStore(dataDir);
const [command, arg] = process.argv.slice(2);

try {
  if (command === 'capturar') {
    const queued = await requestFullCapture(store, 'Linha de comando');
    log('captura', `${queued} dashboard(s) na fila.`);
    const summary = await runCaptureQueue({ store, config, dataDir });
    log('captura', `Concluído: ${summary.successes} ok, ${summary.failures} com falha.`);
    process.exitCode = summary.failures ? 1 : 0;
  } else if (command === 'ppr') {
    // Use the running server's publication queue to avoid two processes writing
    // the same generation/state concurrently. Standalone mode still works.
    let result;
    try {
      const response = await fetch(`http://127.0.0.1:${config.porta}/api/state`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'capture-ppr' }), signal: AbortSignal.timeout(120000)
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || `A Central respondeu ${response.status}.`);
      result = body;
    } catch (error) {
      if (error?.cause?.code !== 'ECONNREFUSED') throw error;
      result = await publishPprImages({ store, dataDir });
    }
    log('ppr', result.skipped ? 'O PPR está desativado; nada foi gerado.' : `${result.slides} imagem(ns) gerada(s).`);
  } else if (command === 'importar') {
    if (!arg) throw new Error('Informe o arquivo: node server/cli.mjs importar caminho\do\arquivo.json');
    const parsed = JSON.parse((await fs.readFile(arg, 'utf8')).replace(/^﻿/, ''));
    // Aceita o arquivo central.json completo ({ payload, revision... }) ou só o conteúdo (payload).
    const payload = parsed?.payload && typeof parsed.payload === 'object' ? parsed.payload : parsed;
    if (!payload || typeof payload !== 'object' || (!Array.isArray(payload.urls) && !Array.isArray(payload.stations))) {
      throw new Error('O arquivo não parece ser uma configuração da Central (faltam "urls" e "stations").');
    }
    const result = await store.update(() => payload, {});
    log('importar', `Configuração importada: ${(payload.urls || []).length} dashboard(s), ${(payload.stations || []).length} TV(s), revisão ${result.row.revision}.`);
  } else {
    console.log('Comandos: capturar | ppr | importar <arquivo.json>');
    process.exitCode = 1;
  }
} catch (error) {
  console.error(`Erro: ${conciseError(error)}`);
  process.exitCode = 1;
}
