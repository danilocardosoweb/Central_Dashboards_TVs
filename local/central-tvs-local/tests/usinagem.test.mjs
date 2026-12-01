import assert from 'node:assert/strict';
import test from 'node:test';
import { periodRange } from '../web/services/usinagem-period.mjs';
import { groupByUnit, aggregate } from '../web/services/usinagem-service.mjs';
import { captureDashboardImage } from '../server/capture.mjs';

test('Usinagem: hoje, ontem, mês e dias fecham intervalos de calendário', () => {
  const now = new Date(2026, 10, 18, 14, 30);
  const today = periodRange('today', {}, now);
  assert.equal(today.from.getHours(), 0);
  assert.equal(today.from.getDate(), 18);
  assert.equal(today.to.getDate(), 19);
  const yesterday = periodRange('yesterday', {}, now);
  assert.equal(yesterday.from.getDate(), 17);
  assert.equal(yesterday.to.getDate(), 18);
  const month = periodRange('month', {}, now);
  assert.equal(month.from.getDate(), 1);
  assert.equal(month.to.getDate(), 19);
  assert.equal(periodRange('7', {}, now).from.getDate(), 12);
});

test('Usinagem: personalizado inclui o último dia e rejeita período invertido', () => {
  const range = periodRange('custom', { start: '2026-11-01', end: '2026-11-18' });
  assert.equal(range.from.getDate(), 1);
  assert.equal(range.to.getDate(), 19);
  assert.throws(() => periodRange('custom', { start: '2026-11-18', end: '2026-11-01' }));
  assert.throws(() => periodRange('custom', {}));
});

test('Usinagem: refugo usa a quantidade refugadas e mantém unidades separadas', () => {
  const rows = [
    { maquina: 'A', unidade: 'PC', quantidade: 100, qtd_refugo: 4 },
    { maquina: 'A', unidade: 'KG', quantidade: '20,5', qtd_refugo: '1,5' },
    { maquina: 'B', unidade: 'PC', quantidade: 50, qtd_refugo: 10 }
  ];
  const scrap = groupByUnit(rows, 'maquina', {}, 'scrap');
  assert.equal(scrap[0].total, 10);
  assert.equal(scrap.find(x => x.name === 'A · PC').total, 4);
  assert.equal(scrap.find(x => x.name === 'A · KG').total, 1.5);
  const totals = aggregate(rows);
  assert.equal(totals.find(x => x.unit === 'PC').good, 150);
  assert.equal(totals.find(x => x.unit === 'KG').good, 20.5);
  assert.equal(totals.find(x => x.unit === 'PC').productivity, null);
});

test('Usinagem: aviso de fonte ausente não é publicado como imagem válida', async () => {
  const page = {
    goto: async () => {}, waitForFunction: async () => {},
    evaluate: async () => 'unconfigured',
    screenshot: async () => { throw new Error('Não deveria capturar a mensagem de erro.'); }
  };
  const result = await captureDashboardImage(page, {
    id: 'usi', type: 'usinagem-screen', combined: 'http://localhost:8787/dashboards/usinagem.html'
  }, { detectionTimeoutMs: 100, navigationTimeoutMs: 100 });
  assert.equal(result.ok, false);
  assert.match(result.error, /não possui dados válidos/);
});
