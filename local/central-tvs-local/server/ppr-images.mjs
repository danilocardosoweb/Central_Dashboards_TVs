// Gera as telas do PPR em Full HD. O mesmo modelo inclui explicitamente dados ausentes.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { launchBrowser } from './browser.mjs';
import { safeName as safeObjectName } from './util.mjs';

export function pprMaximumFor(indicator) {
  return ['audit-score', 'audit-bands'].includes(indicator?.evaluationProfile) ? 100 : indicator?.evaluationProfile === 'returns' ? 120 : 150;
}
export function pprScaleFor(indicator) {
  return ['audit-score', 'audit-bands'].includes(indicator?.evaluationProfile) ? [100, 75, 50, 25, 0]
    : indicator?.evaluationProfile === 'returns' ? [120, 110, 100, 50, 25, 0] : [150, 125, 100, 75, 50, 0];
}
export function parsePprNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  let text = value.trim();
  if (text.includes(',')) {
    if (!/^[+-]?(?:\d{1,3}(?:\.\d{3})+|\d+),\d+$/.test(text)) return null;
    text = text.replaceAll('.', '').replace(',', '.');
  } else if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) return null;
  const result = Number(text);
  return Number.isFinite(result) ? result : null;
}
export function pprResultFor(indicator) {
  const result = parsePprNumber(indicator?.result);
  return result !== null && result >= 0 && result <= pprMaximumFor(indicator) ? result : null;
}
const numeric = (value, fallback = 0) => parsePprNumber(value) ?? fallback;
const escapeHtml = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
const percent = value => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
const enabledIndicators = ppr => (Array.isArray(ppr?.indicators) ? ppr.indicators : []).filter(item => item && item.enabled !== false).sort((a, b) => numeric(a.order, 999) - numeric(b.order, 999));
const validColor = (value, fallback) => /^#[0-9a-f]{6}$/i.test(String(value)) ? String(value) : fallback;
function ruleFor(ppr, value) {
  if (value === null) return { color: '#64748b', message: 'Sem dados' };
  const rule = (Array.isArray(ppr?.rules) ? ppr.rules : []).find(rule => value >= numeric(rule?.min) && value <= numeric(rule?.max, 150));
  return { color: validColor(rule?.color, value >= 100 ? '#10b8a8' : '#3b82f6'), message: String(rule?.message || (value >= 100 ? 'Meta atingida' : 'Abaixo da meta')) };
}
function bandLabel(indicator, value) {
  if (value === null) return '';
  const band = (Array.isArray(indicator?.performanceBands) ? indicator.performanceBands : []).find(item => parsePprNumber(item?.percent) === value);
  const label = String(band?.label ?? '').trim();
  const unit = String(indicator?.unit ?? '').trim();
  return label && unit && !label.toLocaleLowerCase('pt-BR').includes(unit.toLocaleLowerCase('pt-BR')) ? `${label} ${unit}` : label;
}
function measure(indicator) {
  const value = String(indicator?.operationalValue ?? '').trim();
  const unit = String(indicator?.unit ?? '').trim();
  return value ? `${value}${unit ? ` ${unit}` : ''}` : '';
}

// Seis cartões por página mantêm títulos e números legíveis, sem omitir indicadores extras.
export function buildPprImageSlides(ppr) {
  if (!ppr?.enabled) return [];
  const indicators = enabledIndicators(ppr);
  const slides = [];
  const addSummary = (kind, prefix, title) => {
    const count = Math.max(1, Math.ceil(indicators.length / 6));
    for (let index = 0; index < count; index += 1) slides.push({
      id: index ? `${prefix}-${index + 1}` : prefix, kind, title, indicators: indicators.slice(index * 6, (index + 1) * 6), page: index + 1, pages: count
    });
  };
  if (ppr.showSummary !== false) addSummary('summary', 'ppr-summary', 'Resumo executivo do PPR');
  if (ppr.showIndicators !== false && indicators.length) {
    if (ppr.displayMode === 'general') addSummary('general', 'ppr-general', 'Painel geral do PPR');
    else indicators.forEach((indicator, index) => slides.push({ id: `ppr-${indicator.id || `${safeObjectName(indicator.name)}-${index}`}`, kind: 'individual', title: indicator.name || 'Indicador do PPR', indicator }));
  }
  return slides;
}
function header(ppr) {
  return `<header><div class="heading"><div class="kicker">${ppr.referencePeriod === '2026/2027' ? 'PPR 2026/2027 · pagamento JUL/2027' : 'PROGRAMA DE PARTICIPAÇÃO NOS RESULTADOS'}</div><h1>${escapeHtml(ppr.title || 'Acompanhamento do PPR')}</h1></div><div class="period"><i></i>Período ${escapeHtml(ppr.referencePeriod || 'Não informado')}</div></header>`;
}
function summaryHtml(ppr, slide) {
  const all = enabledIndicators(ppr);
  const valid = all.filter(indicator => pprResultFor(indicator) !== null);
  const average = valid.length ? valid.reduce((sum, indicator) => sum + pprResultFor(indicator), 0) / valid.length : null;
  const reached = valid.filter(indicator => pprResultFor(indicator) >= 100).length;
  const indicators = slide.indicators || all.slice(0, 6);
  const cards = indicators.map(indicator => {
    const value = pprResultFor(indicator), rule = ruleFor(ppr, value);
    const expected = bandLabel(indicator, value), actual = value === null ? '' : measure(indicator);
    return `<article class="indicator-card" style="--accent:${rule.color}"><div class="indicator-head"><strong>${escapeHtml(indicator.name || 'Indicador')}</strong><em>${escapeHtml(rule.message)}</em></div><div class="indicator-result"><b class="${value === null ? 'missing-small' : ''}">${value === null ? 'Sem dados' : escapeHtml(percent(value))}</b><span>${escapeHtml(actual ? `Realizado ${actual}` : value === null ? 'Aguardando resultado' : 'Resultado informado')}</span></div><div class="progress"><i style="width:${value === null ? 0 : value / pprMaximumFor(indicator) * 100}%"></i></div><div class="indicator-meta"><span>${escapeHtml(expected ? `Faixa ${expected}` : 'Faixa não informada')}</span><span>Meta 100%</span></div></article>`;
  }).join('');
  const angle = average === null ? 0 : Math.min(360, average / 150 * 360);
  return `${header(ppr)}<main class="summary"><section class="score-card"><div class="ring" style="--angle:${angle}deg"><div>${average === null ? 'Sem dados' : escapeHtml(percent(average))}</div></div><div><small>ÍNDICE CONSOLIDADO</small><strong>${reached} de ${all.length}<br>indicadores na meta</strong><p>${all.length - valid.length} sem dados · ${slide.page || 1}/${slide.pages || 1} páginas</p></div></section><section class="stats"><article><small>Indicadores ativos</small><b>${all.length}</b></article><article><small>Meta atingida</small><b>${reached}</b></article><article><small>Sem dados</small><b>${all.length - valid.length}</b></article></section><section class="indicator-grid">${cards || '<article class="empty">Nenhum indicador ativo.</article>'}</section></main>`;
}
function thermometer(indicator, color) {
  const maximum = pprMaximumFor(indicator), value = pprResultFor(indicator);
  const ticks = pprScaleFor(indicator).map(tick => `<div class="tick ${tick === 100 ? 'target' : ''}" style="top:${(1 - tick / maximum) * 100}%"><div><span>${tick === 100 ? '100% Meta' : `${tick}%`}</span><small>${escapeHtml(bandLabel(indicator, tick))}</small></div></div>`).join('');
  return `<section class="gauge-card"><div class="thermometer"><div class="tube"><div class="tube-inner"><div class="fill" style="height:${value === null ? 0 : value / maximum * 100}%;--accent:${color}"></div></div></div><div class="bulb" style="--accent:${value === null ? '#cbd5e1' : color}"></div><div class="ticks">${ticks}</div></div>${value === null ? '<div class="gauge-empty">Aguardando resultado</div>' : ''}</section>`;
}
function individualHtml(ppr, indicator) {
  const value = pprResultFor(indicator), rule = ruleFor(ppr, value);
  const actual = value === null ? '' : measure(indicator), expected = bandLabel(indicator, value);
  const goal = value === null ? 'Resultado ainda não informado' : value >= 100 ? value === 100 ? 'Meta atingida' : `${percent(value - 100)} acima da meta` : `Faltam ${percent(100 - value)} para atingir a meta`;
  return `${header(ppr)}<main class="individual">${thermometer(indicator, rule.color)}<section class="result-card" style="--accent:${rule.color}"><div class="performance">● DESEMPENHO ATUAL</div><div class="big-value ${value === null ? 'missing' : ''}">${value === null ? 'Sem dados' : `${escapeHtml(value.toLocaleString('pt-BR', { maximumFractionDigits: 2 }))}<span>%</span>`}</div><div class="goal">${escapeHtml(goal)}</div><h2>${escapeHtml(indicator.name || 'Indicador do PPR')}</h2><p class="description">${escapeHtml(indicator.description || '')}</p><div class="values">${actual ? `<article><small>Valor realizado</small><strong>${escapeHtml(actual)}</strong></article>` : ''}${expected ? `<article><small>Faixa esperada</small><strong>${escapeHtml(expected)}</strong></article>` : ''}</div><div class="progress large"><i style="width:${value === null ? 0 : value / pprMaximumFor(indicator) * 100}%"></i></div><div class="status">${escapeHtml(rule.message)}</div><footer>Referência: ${escapeHtml(indicator.referenceDate || 'Não informada')} · Atualização dos dados: ${escapeHtml(String(indicator.updatedAt || ppr.updatedAt || 'Não informada').replace('T', ' ').slice(0, 16))}</footer></section></main>`;
}
export function buildPprSlideHtml(ppr, slide) {
  const dark = ppr.theme === 'dark';
  const content = slide.kind === 'individual' ? individualHtml(ppr, slide.indicator) : summaryHtml(ppr, slide);
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  *{box-sizing:border-box}html,body{margin:0;width:1920px;height:1080px;overflow:hidden;font-family:"Segoe UI",Arial,sans-serif;color:${dark ? '#f1f5f9' : '#071a3d'}}
  body{padding:36px 60px 32px;border-top:8px solid #2563eb;background:${dark ? 'radial-gradient(circle at 90% 0,#172554 0,#071426 50%,#020617 100%)' : 'radial-gradient(circle at 90% 0,#dbeafe 0,#f8fbff 48%,#fff 100%)'}}
  header{height:136px;display:flex;justify-content:space-between;gap:24px;align-items:flex-start}.heading{min-width:0;flex:1}.kicker{font-size:18px;letter-spacing:5px;color:${dark ? '#93c5fd' : '#2563eb'};font-weight:800}h1{font-size:54px;line-height:1.08;margin:13px 0 0;letter-spacing:-1.5px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.period{flex:none;max-width:430px;margin-top:12px;padding:16px 24px;border:1px solid #bfdbfe;border-radius:40px;background:${dark ? '#172554' : '#eff6ff'};color:${dark ? '#dbeafe' : '#1e40af'};font-size:22px;font-weight:700;overflow-wrap:anywhere}.period i{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:12px;background:#22c55e}
  main{height:868px}.gauge-card,.result-card,.score-card,.stats article,.indicator-card{border:1px solid ${dark ? '#334155' : '#d6e1f0'};background:${dark ? '#0f1e33' : 'rgba(255,255,255,.96)'};border-radius:28px;box-shadow:0 18px 45px rgba(15,23,42,.08)}
  .individual{display:grid;grid-template-columns:620px minmax(0,1fr);gap:30px}.gauge-card{position:relative}.thermometer{position:absolute;left:55px;top:100px;width:520px;height:650px}.tube{position:absolute;left:60px;top:0;width:134px;height:570px;border:9px solid #94a3b8;border-radius:75px 75px 35px 35px;background:${dark ? '#1e293b' : '#fff'}}.tube-inner{position:absolute;inset:10px;overflow:hidden;border-radius:56px 56px 22px 22px}.fill{position:absolute;left:0;right:0;bottom:0;border-radius:56px 56px 18px 18px;background:var(--accent)}.bulb{position:absolute;left:73px;top:540px;width:108px;height:108px;border:9px solid #94a3b8;border-radius:50%;background:var(--accent);box-shadow:inset 0 0 0 10px rgba(255,255,255,.4)}.ticks{position:absolute;left:220px;top:0;width:290px;height:570px}.tick{position:absolute;left:0;right:0;display:flex;gap:12px;align-items:center;transform:translateY(-50%)}.tick:before{content:"";width:24px;flex:none;border-top:2px solid #64748b}.tick>div{min-width:0}.tick span{font-size:21px;font-weight:750;white-space:nowrap}.tick small{display:block;margin-top:1px;font-size:16px;line-height:1.1;color:${dark ? '#cbd5e1' : '#64748b'};max-height:36px;overflow:hidden;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.tick.target:before{border-top:5px solid ${dark ? '#e2e8f0' : '#0f172a'}}.tick.target span{font-size:22px}.gauge-empty{position:absolute;bottom:40px;left:34px;right:34px;text-align:center;color:${dark ? '#cbd5e1' : '#64748b'};font-size:25px}
  .result-card{padding:38px 52px;position:relative;min-width:0}.performance{font-size:18px;letter-spacing:3px;font-weight:800;color:var(--accent)}.big-value{font-size:132px;font-weight:800;line-height:1.1;letter-spacing:-5px;margin-top:8px;white-space:nowrap}.big-value span{font-size:65px;color:#93c5fd;letter-spacing:-1px}.big-value.missing{font-size:78px;letter-spacing:-2px;color:#64748b;margin:28px 0 18px}.goal{font-size:23px;font-weight:700;color:var(--accent);margin:5px 0 22px}.result-card h2{font-size:43px;line-height:1.13;margin:0 0 14px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.description{font-size:25px;line-height:1.2;color:${dark ? '#cbd5e1' : '#64748b'};margin:0 0 20px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.values{display:flex;gap:16px}.values article{flex:1;min-width:0;border:1px solid #d6e1f0;border-radius:18px;padding:15px 18px}.values small{display:block;font-size:17px;color:${dark ? '#cbd5e1' : '#64748b'}}.values strong{display:block;margin-top:6px;font-size:26px;overflow-wrap:anywhere;max-height:64px;overflow:hidden}.progress{height:9px;border-radius:10px;background:${dark ? '#334155' : '#e7edf4'};overflow:hidden}.progress i{display:block;height:100%;border-radius:10px;background:var(--accent)}.large{margin-top:20px}.status{display:inline-block;margin-top:18px;border-left:6px solid var(--accent);padding:12px 20px;background:${dark ? '#172a40' : '#eff6ff'};font-size:25px;font-weight:800;max-width:100%;overflow-wrap:anywhere;max-height:86px;overflow:hidden}.result-card footer{position:absolute;left:52px;right:52px;bottom:24px;border-top:1px solid #d6e1f0;padding-top:15px;font-size:17px;line-height:1.25;color:${dark ? '#cbd5e1' : '#64748b'};max-height:70px;overflow:hidden;overflow-wrap:anywhere}
  .summary{display:grid;grid-template-columns:570px minmax(0,1fr);grid-template-rows:260px minmax(0,1fr);gap:22px}.score-card{padding:26px;display:flex;gap:24px;align-items:center}.ring{width:178px;height:178px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#2563eb var(--angle),#cbd5e1 0);position:relative;flex:none}.ring:before{content:"";position:absolute;inset:15px;border-radius:50%;background:${dark ? '#0f1e33' : '#fff'}}.ring div{z-index:1;font-size:37px;font-weight:800;text-align:center}.score-card small,.stats small{color:${dark ? '#cbd5e1' : '#64748b'};font-weight:700;letter-spacing:1px}.score-card strong{display:block;font-size:28px;line-height:1.2;margin-top:12px}.score-card p{font-size:19px;color:${dark ? '#cbd5e1' : '#64748b'}}.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.stats article{padding:34px;display:flex;flex-direction:column;justify-content:center}.stats small{font-size:19px}.stats b{font-size:68px;margin-top:16px}.indicator-grid{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:18px}.indicator-card{position:relative;overflow:hidden;padding:24px 26px;min-width:0}.indicator-card:before{content:"";position:absolute;left:0;top:0;bottom:0;width:7px;background:var(--accent)}.indicator-head{display:flex;justify-content:space-between;gap:16px;align-items:start}.indicator-head strong{font-size:23px;line-height:1.15;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.indicator-head em{font-size:16px;font-style:normal;flex:none;max-width:150px;color:var(--accent);padding:7px 10px;border-radius:16px;background:${dark ? '#172a40' : '#eff6ff'};overflow-wrap:anywhere;max-height:56px;overflow:hidden}.indicator-result{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:18px 0}.indicator-result b{font-size:48px;color:var(--accent);white-space:nowrap}.indicator-result .missing-small{font-size:32px}.indicator-result span{font-size:18px;color:${dark ? '#cbd5e1' : '#64748b'};max-height:46px;overflow:hidden;overflow-wrap:anywhere}.indicator-meta{display:flex;justify-content:space-between;gap:20px;margin-top:14px;font-size:18px;color:${dark ? '#cbd5e1' : '#64748b'}}.indicator-meta span{min-width:0;overflow-wrap:anywhere;max-height:44px;overflow:hidden}.indicator-meta span:last-child{flex:none}.empty{grid-column:1/-1;padding:50px;font-size:30px}

  .tick{align-items:flex-start;transform:translateY(-13px)}.tick:before{margin-top:13px}.tick small{display:block;height:48px;max-height:48px;line-height:1.1}.tick small:empty{display:none}
  .heading h1{display:block;height:96px;max-height:96px}
  .result-card{display:grid;grid-template-rows:24px 150px 48px minmax(92px,1fr) 62px 90px 10px 64px 60px;gap:8px;padding-bottom:24px}.result-card>*{min-width:0;margin:0}.result-card h2{display:block;max-height:none;overflow:hidden;align-self:stretch;font-size:43px;line-height:1.12}.result-card .description{display:block;max-height:62px;margin:0;font-size:24px;line-height:1.2;align-self:stretch}.result-card .goal{margin:0;align-self:center;font-size:23px;line-height:1.08}.result-card .big-value{margin:0;align-self:center}.result-card .missing{margin:0}.result-card .values{margin:0;align-self:stretch}.result-card .status{margin:0;align-self:start;font-size:25px;line-height:1.1;max-height:64px}.result-card .large{margin:0}.result-card footer{position:static;margin:0;font-size:17px;line-height:1.2;padding-top:12px;max-height:60px;align-self:end}.values strong{display:block;font-size:26px;line-height:1.1;max-height:58px}.indicator-card{display:flex;flex-direction:column}.indicator-head{min-height:56px}.indicator-result{flex:1}.indicator-meta{margin-top:12px}.indicator-head strong{display:block;max-height:56px}
  </style></head><body>${content}</body></html>`;
}

export async function preparePprPage(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const targets = ['header h1', '.result-card h2', '.result-card .description', '.values strong', '.tick small', '.indicator-head strong'];
    for (const selector of targets) {
      for (const node of document.querySelectorAll(selector)) {
        const minimum = selector.includes('h2') ? 30 : selector.includes('h1') ? 32 : selector.includes('tick') ? 13 : 17;
        let size = parseFloat(getComputedStyle(node).fontSize);
        while ((node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1) && size > minimum) {
          node.style.fontSize = (--size) + 'px';
        }
      }
    }
  });
}

const ignoredMetadata = new Set(['renderedSlides', 'previousRenderedSlides', 'renderedAt', 'renderVersion', 'renderGeneration', 'renderStatus', 'renderError', 'renderSourceUpdatedAt', 'audit', 'updatedBy']);
function fingerprintValue(value, root = false) {
  if (Array.isArray(value)) return value.map(item => fingerprintValue(item));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().filter(key => !ignoredMetadata.has(key) && !(root && key === 'updatedAt')).map(key => [key, fingerprintValue(value[key])]));
}
export function pprRenderFingerprint(ppr) {
  // The template revision deliberately invalidates images when this renderer changes.
  return crypto.createHash('sha256').update(JSON.stringify({ template: 2, ppr: fingerprintValue(ppr || {}, true) })).digest('hex').slice(0, 16);
}

export async function renderPprImages({ dataDir, ppr, sourceRevision }) {
  const slides = buildPprImageSlides(ppr);
  if (!slides.length) throw new Error('O PPR não possui telas ativas para gerar.');
  const fingerprint = pprRenderFingerprint(ppr);
  const generation = `rev-${numeric(sourceRevision)}-${fingerprint}-${Date.now()}`;
  const folder = path.join(dataDir, 'imagens', 'ppr', generation);
  await fs.mkdir(folder, { recursive: true });
  let browser, context;
  const produced = [];
  try {
    browser = await launchBrowser({ headless: true });
    context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', colorScheme: ppr.theme === 'dark' ? 'dark' : 'light', reducedMotion: 'reduce' });
    for (const slide of slides) {
      const page = await context.newPage();
      await page.setContent(buildPprSlideHtml(ppr, slide), { waitUntil: 'domcontentloaded' });
      await preparePprPage(page);
      const image = await page.screenshot({ type: 'png', fullPage: false });
      await page.close();
      const metadata = await sharp(image).metadata();
      if (metadata.width !== 1920 || metadata.height !== 1080) throw new Error(`A imagem ${slide.id} foi gerada em tamanho inválido.`);
      const fileName = `${safeObjectName(slide.id)}.png`;
      await fs.writeFile(path.join(folder, fileName), image);
      produced.push({ id: slide.id, kind: slide.kind, title: slide.title, page: slide.page || 1, pageCount: slide.pages || 1, indicatorIds: (slide.indicators || (slide.indicator ? [slide.indicator] : [])).map(item => String(item.id || '')), imageUrl: `/imagens/ppr/${generation}/${fileName}`, objectName: `ppr/${generation}/${fileName}`, width: 1920, height: 1080, duration: Math.max(5, Math.min(300, numeric(ppr.duration, 30))), fingerprint });
    }
  } catch (error) {
    await fs.rm(folder, { recursive: true, force: true }).catch(() => {});
    throw error;
  } finally {
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
  }
  return { slides: produced, fingerprint, generation, generatedAt: new Date().toISOString() };
}

/** Remove only explicitly unreferenced generations; callers must retain current/previous media. */
export async function removePprGenerations(dataDir, slides, retainedSlides = []) {
  const retained = new Set(retainedSlides.map(slide => String(slide?.objectName || '').split('/')[1]));
  const folders = new Set((Array.isArray(slides) ? slides : []).map(slide => String(slide?.objectName || '').split('/')[1]).filter(Boolean));
  let removed = 0;
  for (const generation of folders) {
    if (!/^rev-[A-Za-z0-9_-]+$/.test(generation) || retained.has(generation)) continue;
    const folder = path.resolve(dataDir, 'imagens', 'ppr', generation);
    const root = path.resolve(dataDir, 'imagens', 'ppr');
    if (path.dirname(folder) !== root) continue;
    await fs.rm(folder, { recursive: true, force: true });
    removed += 1;
  }
  return { removed };
}
