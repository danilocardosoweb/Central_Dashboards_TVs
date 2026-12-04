import {oeePeriods} from './oee.mjs';
// All dates are business calendar dates in São Paulo, independent of the PC timezone.
export const ZONE = 'America/Sao_Paulo';
export const clean = value => String(value ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200d\ufeff]/g, '').replace(/\s+/g, ' ').trim();
export const normalize = value => clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function numeric(value) {
  if (value == null || clean(value) === '') return null;
  const s = clean(value);
  const n = Number(s.includes(',') ? s.replaceAll('.', '').replace(',', '.') : s);
  return Number.isFinite(n) ? n : null;
}
export function unit(value) {
  const u = normalize(value);
  if (['pc','pcs','pç','pçs','peca','pecas','un','unid'].includes(u)) return 'PC';
  if (['kg','kgs','quilo','quilos'].includes(u)) return 'KG';
  return null;
}
export function dayKey(value) {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return null;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map(x => [x.type,x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export function addDays(day, count) {
  const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + count);
  return d.toISOString().slice(0,10);
}
export function addMonths(day, count) {
  const d = new Date(`${day.slice(0,7)}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + count);
  return d.toISOString().slice(0,10);
}
export function midnight(day) {
  // Find the UTC instant for midnight in ZONE (also supports historical offset changes).
  let t = Date.parse(`${day}T00:00:00Z`);
  const wall = Date.parse(`${day}T00:00:00Z`);
  for (let i=0; i<3; i++) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23' }).formatToParts(new Date(t)).map(x=>[x.type,x.value]));
    const actual = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
    t += wall - actual;
  }
  return t;
}
export function calendar(now = new Date()) {
  const today = dayKey(now);
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const week = addDays(today, -(weekday + 6) % 7);
  const month = `${today.slice(0,7)}-01`;
  return { today, week, month, history: addMonths(month,-5), previousMonth: addMonths(month,-1) };
}
export function mergeIntervals(intervals) {
  const rows = intervals.filter(([s,e])=>Number.isFinite(s)&&Number.isFinite(e)&&e>s).sort((a,b)=>a[0]-b[0]);
  const merged=[];
  for (const [s,e] of rows) {
    const last=merged.at(-1);
    if (last && s<=last[1]) last[1]=Math.max(e,last[1]); else merged.push([s,e]);
  }
  return merged;
}
const intervalHours = rows => mergeIntervals(rows).reduce((n,[s,e])=>n+(e-s)/3600000,0);
function interval(row, from=-Infinity, to=Infinity, open=false) {
  const s=Date.parse(row.inicio), e=row.fim ? Date.parse(row.fim) : (open ? to : NaN);
  return [Math.max(s,from),Math.min(e,to)];
}
function mapHours(rows, from, to, open=false) {
  const groups=new Map();
  for(const r of rows) { const k=r.machineKey; if(!groups.has(k))groups.set(k,[]); groups.get(k).push(interval(r,from,to,open)); }
  return [...groups.values()].reduce((n,list)=>n+intervalHours(list),0);
}
function resolveUnits(rows, orders) {
  const byId=new Map(), byOrder=new Map(), byProduct=new Map();
  function add(map,key,u) { if(!key||!u)return; const k=clean(key); if(!map.has(k))map.set(k,new Set()); map.get(k).add(u); }
  for(const o of orders) { const u=unit(o.unidade); add(byId,o.id,u); add(byOrder,o.pedido_seq,u); add(byProduct,o.produto,u); }
  const unique = set => set?.size === 1 ? [...set][0] : null;
  return rows.map(r=>{
    const explicit=unit(r.unidade);
    const linked=unique(byId.get(clean(r.pedido_id))) || unique(byOrder.get(clean(r.pedido_seq || r.ordem_trabalho)));
    const product=unique(byProduct.get(clean(r.produto)));
    const resolved=explicit||linked||product||'N/I';
    return {...r, unit:resolved, unitSource:explicit?'registro':linked?'pedido':product?'produto':'pendente'};
  });
}
export function productDimensions(row) {
  const product=clean(row.produto).toUpperCase();
  const prefix=product.match(/^([A-Z]{3})(\d{3})/) || product.match(/^([A-Z]{2})(\d{4})/);
  const codeLength=product.match(/^(?:[A-Z]{3}\d{3}|[A-Z]{2}\d{4})\d{2}(\d{4})[A-Z]{2,4}$/);
  const explicit=numeric(row.comprimento_acabado_mm);
  const legacy=/^[\d.,]+\s*(?:mm)?$/i.test(clean(row.comprimento_acabado))?numeric(clean(row.comprimento_acabado).replace(/\s*mm$/i,'')):null;
  const length=explicit>0?explicit:legacy>0?legacy:codeLength?Number(codeLength[1]):null;
  return {tool:prefix?`${prefix[1]}${prefix[2]}`:null,lengthMm:length>0?length:null};
}
export function attachPhysicalQuantities(rows,tools=[]) {
  const byTool=new Map(),byProduct=new Map();
  const key=s=>clean(s).toUpperCase().replace(/[^A-Z0-9]/g,'');
  for(const t of tools) {
    if(t.ativo===false)continue;
    const tool=key(t.ferramenta),product=key(t.codigo);
    if(tool){if(!byTool.has(tool))byTool.set(tool,[]);byTool.get(tool).push(t);}
    if(product){if(!byProduct.has(product))byProduct.set(product,[]);byProduct.get(product).push(t);}
  }
  return rows.map(row=>{
    const dimensions=productDimensions(row);
    let candidates=byProduct.get(key(row.produto)) || byTool.get(dimensions.tool) || [];
    const exact=candidates.filter(t=>numeric(t.comprimento_mm)>0&&numeric(t.comprimento_mm)===dimensions.lengthMm);
    if(exact.length)candidates=exact;
    // No arbitrary first match or average when the tool has conflicting weights.
    const weights=[...new Set(candidates.map(t=>numeric(t.peso_linear)))];
    const linear=weights.length===1&&weights[0]>0?weights[0]:null;
    const kgPerPiece=linear&&dimensions.lengthMm?linear*dimensions.lengthMm/1000:null;
    const pieces=row.unit==='PC'?row.good:row.unit==='KG'&&kgPerPiece?row.good/kgPerPiece:null;
    const kg=row.unit==='KG'?row.good:row.unit==='PC'&&kgPerPiece?row.good*kgPerPiece:null;
    return {...row,physical:{PC:pieces,KG:kg,kgPerPiece,estimatedPC:row.unit==='KG'&&pieces!==null,estimatedKG:row.unit==='PC'&&kg!==null}};
  });
}
function physicalTotals(rows,now) {
  return Object.fromEntries(['PC','KG'].map(u=>{
    const known=rows.filter(r=>r.physical?.[u]!=null),valid=known.filter(r=>r.validInterval);
    const hours=mapHours(valid,-Infinity,+now),quantity=known.reduce((n,r)=>n+r.physical[u],0);
    const estimated=known.filter(r=>r.physical[`estimated${u}`]).length;
    return [u,{quantity:known.length?quantity:null,productivity:hours>0?valid.reduce((n,r)=>n+r.physical[u],0)/hours:null,hours,
      records:known.length,totalRecords:rows.length,missing:rows.length-known.length,estimated,validTimeRecords:valid.length,
      partial:known.length<rows.length,conversion:estimated>0}];
  }));
}
const isMachining=r=>normalize(r.tipo)==='usinagem'&&!r.exp_stage&&!r.exp_fluxo_id&&!r.etapa_embalagem&&!['embalagem','alunica'].includes(normalize(r.exp_unidade));
export function palletEvents(source,now=new Date()) {
  const groups=new Map();
  for(const r of source.filter(isMachining)){
    const code=clean(r.rack_acabado).toUpperCase(),start=Date.parse(r.inicio);
    if(!code||!Number.isFinite(start)||start>+now||['0','NULL','N/A','SEM RACK'].includes(code))continue;
    if(!groups.has(code))groups.set(code,[]);groups.get(code).push(r);
  }
  return [...groups].map(([code,rows])=>{
    const first=rows.toSorted((a,b)=>Date.parse(a.inicio)-Date.parse(b.inicio))[0];
    const closed=rows.filter(r=>r.rack_finalizado===true&&Date.parse(r.fim)>=Date.parse(r.inicio)&&Date.parse(r.fim)<=+now).toSorted((a,b)=>Date.parse(a.fim)-Date.parse(b.fim))[0];
    return {code,generatedAt:Date.parse(first.inicio),finishedAt:closed?Date.parse(closed.fim):null,operator:clean(first.operador)||'Não informado'};
  });
}
function palletCounts(events,from,to) {
  const selected=events.filter(e=>e.generatedAt>=from&&e.generatedAt<to);
  return {generated:selected.length,finished:events.filter(e=>e.finishedAt!=null&&e.finishedAt>=from&&e.finishedAt<to).length,
    open:selected.filter(e=>e.finishedAt==null||e.finishedAt>=to).length};
}
export function shiftOf(value) {
  const date=new Date(value);if(!Number.isFinite(+date))return {id:null,day:null};
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:ZONE,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(x=>[x.type,x.value]));
  const minute=Number(p.hour)*60+Number(p.minute),day=dayKey(date);
  if(minute>=390&&minute<971)return {id:'TB',day};
  if(minute>=971)return {id:'TC',day};
  if(minute<=80)return {id:'TC',day:addDays(day,-1)};
  return {id:null,day};
}
function shiftComparison(rows,stops,pallets,now) {
  const end=shiftOf(now).day,from=addDays(end,-7);
  const scope=rows.filter(r=>{const s=shiftOf(r.inicio);return s.id&&s.day>=from&&s.day<end;});
  const shifts=[{id:'TB',name:'Turno B',hours:'06:30–16:10',begin:390,end:971},{id:'TC',name:'Turno C',hours:'16:11–01:20',begin:971,end:1521}].map(s=>{
    const selected=scope.filter(r=>shiftOf(r.inicio).id===s.id);
    const ranges=Array.from({length:7},(_,i)=>{const base=midnight(addDays(from,i));return [base+s.begin*60000,base+s.end*60000];});
    const generated=pallets.filter(e=>{const d=shiftOf(e.generatedAt);return d.id===s.id&&d.day>=from&&d.day<end;}).length;
    return {id:s.id,name:s.name,hours:s.hours,measures:physicalTotals(selected,now),records:selected.length,pallets:generated,
      productiveHours:mapHours(selected.filter(r=>r.validInterval),-Infinity,+now),
      stopHours:ranges.reduce((n,[start,end])=>n+mapHours(stops,start,end,true),0)};
  });
  function leader(metric,u){
    const eligible=shifts.filter(s=>s.records&&s.measures[u].missing===0&&s.measures[u][metric]!=null);
    if(eligible.length!==2)return null;
    const high=Math.max(...eligible.map(s=>s.measures[u][metric]));
    return {names:eligible.filter(s=>Math.abs(s.measures[u][metric]-high)<1e-7).map(s=>s.name),value:high};
  }
  const operators=[...new Set(scope.map(r=>clean(r.operador)||'Não informado'))].map(name=>{
    const selected=scope.filter(r=>(clean(r.operador)||'Não informado')===name);
    return {name,shifts:[...new Set(selected.map(r=>shiftOf(r.inicio).id))],measures:physicalTotals(selected,now),records:selected.length,
      pallets:pallets.filter(e=>e.operator===name&&shiftOf(e.generatedAt).id&&shiftOf(e.generatedAt).day>=from&&shiftOf(e.generatedAt).day<end).length};
  }).sort((a,b)=>(b.measures.PC.productivity??-1)-(a.measures.PC.productivity??-1));
  return {from,to:addDays(end,-1),shifts,operators,leaders:{pieces:leader('quantity','PC'),kg:leader('quantity','KG'),piecesPerHour:leader('productivity','PC'),kgPerHour:leader('productivity','KG')}};
}
function periodShifts(selected,now,totals){
 const groups=[{id:'TB',name:'Turno B'},{id:'TC',name:'Turno C'}];
 if(selected.some(r=>!shiftOf(r.inicio).id))groups.push({id:null,name:'Fora dos turnos'});
 return groups.map(group=>{const rows=selected.filter(r=>shiftOf(r.inicio).id===group.id),measures=physicalTotals(rows,now);return {...group,records:rows.length,measures,shares:Object.fromEntries(['PC','KG'].map(u=>{const n=rows.length?measures[u].quantity:0,d=totals[u].quantity;return [u,n!==null&&d>0?n/d*100:null];}))};});
}
function summarize(rows, stops, fromDay, toDay, now, quality, pallets) {
  const from=midnight(fromDay), to=Math.min(midnight(toDay),+now);
  const selected=rows.filter(r=>Date.parse(r.inicio)>=from && Date.parse(r.inicio)<to);
  const byUnit=[];
  for(const u of [...new Set(selected.map(r=>r.unit))].sort()) {
    const items=selected.filter(r=>r.unit===u);
    const good=items.reduce((n,r)=>n+r.good,0), scrap=items.reduce((n,r)=>n+r.scrap,0);
    const valid=items.filter(r=>r.validInterval);
    const hours=mapHours(valid,-Infinity,+now);
    const validGood=valid.reduce((n,r)=>n+r.good,0);
    const postScrap=items.reduce((n,r)=>n+(quality.get(r.id)||0),0);
    byUnit.push({unit:u,good,scrap,gross:good+scrap,net:Math.max(0,good-postScrap),postScrap,
      scrapRate:good+scrap>0?scrap/(good+scrap)*100:null,
      hours,productivity:hours>0?validGood/hours:null,records:items.length,
      inferred:items.filter(r=>r.unitSource!=='registro'&&r.unit!=='N/I').length});
  }
  const validStops=stops.filter(r=>Date.parse(r.inicio)<to && (!r.fim || Date.parse(r.fim)>from));
  const stopGroups = field => {
    const map=new Map();
    for(const s of validStops) { const k=field(s); if(!map.has(k))map.set(k,[]); map.get(k).push(s); }
    return [...map].map(([name,items])=>({name,hours:mapHours(items,from,to,true),count:items.length})).sort((a,b)=>b.hours-a.hours);
  };
  const machines=[...new Set(selected.map(r=>r.machineKey))].map(key=>{
    const items=selected.filter(r=>r.machineKey===key);
    return {name:items[0].machineName,key,records:items.length,measures:physicalTotals(items,now),units:byUnit.map(t=>{
      const all=items.filter(r=>r.unit===t.unit),valid=all.filter(r=>r.validInterval),hours=mapHours(valid,-Infinity,+now);
      return {unit:t.unit,good:all.reduce((n,r)=>n+r.good,0),productivity:hours>0?valid.reduce((n,r)=>n+r.good,0)/hours:null};
    }).filter(t=>t.good>0), hours:mapHours(items.filter(r=>r.validInterval),-Infinity,+now)};
  }).sort((a,b)=>b.records-a.records);
  const totals=physicalTotals(selected,now);
  return { from:fromDay,to:toDay,units:byUnit,measures:totals,shifts:periodShifts(selected,now,totals),pallets:palletCounts(pallets,from,to),records:selected.length,machines,
    productiveHours:mapHours(rows.filter(r=>r.validInterval),from,to),
    stopHours:mapHours(validStops,from,to,true),stopCount:validStops.length,
    reasons:stopGroups(s=>s.motivo_parada||s.tipo_parada||'Motivo não informado'),
    stopTypes:stopGroups(s=>s.tipo_parada||'Não informado'),
    setupHours:mapHours(validStops.filter(s=>/setup|troca.de.rack/.test(normalize(s.tipo_parada+' '+s.motivo_parada))),from,to,true),
    invalidIntervals:selected.filter(r=>!r.validInterval).length,
    missingUnits:selected.filter(r=>r.unit==='N/I').length,
    latestAt:selected.map(r=>r.inicio).sort().at(-1)||null };
}
const orderKey = order => clean(order.id) || `${clean(order.pedido_seq)}|${clean(order.produto)}`;

function latestPriorityActivity(rows,orders){
  let latest=null, ambiguous=false;
  const seq=row=>clean(row.pedido_seq||row.ordem_trabalho);
  const product=row=>clean(row.produto).toUpperCase();
  for(const row of rows){
    if(!(row.good>0))continue;
    const start=Date.parse(row.inicio),end=Date.parse(row.fim);
    const time=end>=start?end:start;
    const recorded=Date.parse(row.created_at)||0;
    if(!latest||time>latest.time||(time===latest.time&&recorded>latest.recorded)){
      latest={row,time,recorded};
      ambiguous=false;
    }else if(time===latest.time&&recorded===latest.recorded&&
      (seq(row)!==seq(latest.row)||product(row)!==product(latest.row)||clean(row.pedido_id)!==clean(latest.row.pedido_id))){
      ambiguous=true;
    }
  }
  if(!latest||ambiguous)return null;
  const {row,time}=latest, orderNumber=seq(row), item=product(row), linkedId=clean(row.pedido_id);
  const exact=linkedId&&orders.find(order=>clean(order.id)===linkedId&&
    (!orderNumber||clean(order.pedido_seq)===orderNumber)&&(!item||product(order)===item));
  const matches=orderNumber&&item?orders.filter(order=>clean(order.pedido_seq)===orderNumber&&product(order)===item):[];
  const order=exact||(matches.length===1?matches[0]:null);
  return order?{id:orderKey(order),at:new Date(time).toISOString()}:null;
}

export function buildDashboard(raw, {now=new Date(),quantityMeaning='good',dailyTargets={}}={}) {
  const dates=calendar(now), machines=raw.maquinas||[], orders=raw.pedidos||[];
  const names=new Map(machines.map(m=>[clean(m.id),clean(m.nome)]));
  const machineKey = value => {
    const id=clean(value); if(names.has(id))return id;
    const match=machines.find(m=>normalize(m.nome)===normalize(id));
    return match?.id||id||'não-identificada';
  };
  const named = r => {const key=machineKey(r.maquina);return {...r,machineKey:key,machineName:names.get(key)||clean(r.maquina)||'Máquina não identificada'};};
  const production=(raw.apontamentos||[]).filter(isMachining);
  const pallets=palletEvents(raw.paletes||raw.apontamentos||[],now);
  const futureProduction=production.filter(r=>Date.parse(r.inicio)>+now || Date.parse(r.fim)>+now);
  let invalidQuantities=0;
  const rows=attachPhysicalQuantities(resolveUnits(production,orders).filter(r=>{
    if(!r.inicio || !Number.isFinite(Date.parse(r.inicio)) || Date.parse(r.inicio)>+now || Date.parse(r.fim)>+now)return false;
    if(numeric(r.quantidade)===null || numeric(r.quantidade)<0 || (r.qtd_refugo!=null && (numeric(r.qtd_refugo)===null || numeric(r.qtd_refugo)<0))) {invalidQuantities++;return false;} return true;
  }).map(r=>{
    const q=numeric(r.quantidade), scrap=numeric(r.qtd_refugo)||0;
    const good=quantityMeaning==='gross'?q-scrap:q;
    if(good<0)invalidQuantities++;
    return {...named(r),good:Math.max(0,good),scrap,validInterval:Date.parse(r.fim)>Date.parse(r.inicio)};
  }),raw.ferramentas||[]);
  const stops=(raw.paradas||[]).filter(r=>Number.isFinite(Date.parse(r.inicio)) && Date.parse(r.inicio)<+now && (!r.fim || Date.parse(r.fim)>Date.parse(r.inicio))).map(named);
  const quality=new Map(); let qualityUnitMismatch=0;
  const sourceRows=new Map(rows.map(r=>[r.id,r]));
  for(const s of raw.sucata||[]) {
    const row=sourceRows.get(s.apontamento_id);
    if(!row||s.status!=='ativo'||Date.parse(s.created_at)>+now)continue;
    if(unit(s.unidade)!==row.unit) {qualityUnitMismatch++;continue;}
    quality.set(row.id,(quality.get(row.id)||0)+Math.max(0,numeric(s.quantidade_sucateada)||0));
  }
  const tomorrow=addDays(dates.today,1), sum=(from,to)=>summarize(rows,stops,from,to,now,quality,pallets);
  const daily=sum(dates.today,tomorrow), weekly=sum(dates.week,tomorrow), monthly=sum(dates.month,tomorrow);
  const yesterday=sum(addDays(dates.today,-1),dates.today);
  const days=Array.from({length:7},(_,i)=>{const d=addDays(dates.today,i-6);return {day:d,...sum(d,addDays(d,1))};});
  const months=Array.from({length:6},(_,i)=>{const d=addMonths(dates.month,i-5);return {month:d,...sum(d,addMonths(d,1))};});
  const openOrders=orders.filter(o=>!/(cancel|conclu|finaliz|faturad|encerrad)/.test(normalize(o.status)) && (numeric(o.saldo_a_prod)||0)>0);
  const dueOrders=openOrders.filter(o=>/^\d{4}-\d{2}-\d{2}$/.test(o.dt_fatura||''));
  const backlogUnits=[...new Set(openOrders.map(o=>unit(o.unidade)||'N/I'))].sort().map(u=>({unit:u,balance:openOrders.filter(o=>(unit(o.unidade)||'N/I')===u).reduce((n,o)=>n+(numeric(o.saldo_a_prod)||0),0)}));
  const lastProduction=rows.map(r=>r.inicio).sort().at(-1)||null;
  const lastOrderImport=orders.map(o=>o.created_at).filter(Boolean).sort().at(-1)||null;
  const activeStops=stops.filter(r=>!r.fim || Date.parse(r.fim)>+now).map(r=>({machine:r.machineName,reason:r.motivo_parada,since:r.inicio}));
  const candidates=openOrders.map(o=>{
    const linked=rows.filter(r=>(clean(o.id)&&clean(r.pedido_id)===clean(o.id))||(clean(o.pedido_seq)&&clean(r.pedido_seq||r.ordem_trabalho)===clean(o.pedido_seq)));
    const selected=linked.filter(r=>!r.produto||clean(r.produto).toUpperCase()===clean(o.produto).toUpperCase());
    const u=unit(o.unidade)||'N/I', measures=physicalTotals(selected,now);
    const reported=u==='N/I'?null:measures[u].quantity;
    return {id:orderKey(o),order:clean(o.pedido_seq),customerOrder:clean(o.pedido_cliente),client:clean(o.cliente)||'Cliente não informado',
      product:clean(o.produto),tool:productDimensions({produto:o.produto}).tool?.replace(/^([A-Z]+)(\d+)$/,'$1-$2')||'Não informada',
      longLength:productDimensions({produto:o.item_perfil}).lengthMm,finishedLength:productDimensions({produto:o.produto}).lengthMm,
      ordered:numeric(o.qtd_pedido),reported:selected.length?reported:0,reportedPartial:selected.length>0&&(u==='N/I'||measures[u].partial),
      reportedEstimated:selected.length>0&&u!=='N/I'&&measures[u].estimated>0,
      due:o.dt_fatura,dueSource:'dt_fatura',balance:numeric(o.saldo_a_prod),unit:u};
  });
  const priorities=candidates.filter(o=>/^\d{4}-\d{2}-\d{2}$/.test(o.due||'')).toSorted((a,b)=>a.due.localeCompare(b.due)).slice(0,6);
  const sourceIssues={missingUnits:rows.filter(r=>r.unit==='N/I').length,inferredUnits:rows.filter(r=>!['registro','pendente'].includes(r.unitSource)).length,
    invalidIntervals:rows.filter(r=>!r.validInterval).length,invalidQuantities,futureProduction:futureProduction.length,
    futureStops:(raw.paradas||[]).filter(r=>Date.parse(r.inicio)>+now).length,
    invalidStops:(raw.paradas||[]).filter(r=>!Number.isFinite(Date.parse(r.inicio)) || (r.fim&&!(Date.parse(r.fim)>Date.parse(r.inicio)))).length,
    qualityUnitMismatch,missingKg:rows.filter(r=>r.physical.KG==null).length,missingPieces:rows.filter(r=>r.physical.PC==null).length};
  return {version:2,asOf:now.toISOString(),timezone:ZONE,quantityMeaning,dates,daily,weekly,monthly,yesterday,days,months,shiftComparison:shiftComparison(rows,stops,pallets,now),
    lastProduction,lastOrderImport,sourceIssues,activeStops,dailyTargets,oee:oeePeriods(rows,stops,quality,raw,now),
    productionSource:'apontamentos · tipo usinagem · sem etapas de embalagem',
    backlog:{total:orders.length,toProduce:openOrders.length,overdue:dueOrders.filter(o=>o.dt_fatura<dates.today).length,units:backlogUnits,
      next:priorities,candidates,priorityMode:'auto',latestActivity:latestPriorityActivity(rows,orders)},
    unavailable:['OEE: consulte cobertura dos padrões e consistência dos apontamentos antes de incluir na rotação.','Meta: informar metas diárias por unidade.','Situação da máquina em tempo real: a base contém apontamentos, não telemetria.']};
}
