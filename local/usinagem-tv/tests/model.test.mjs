import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDashboard,calendar,dayKey,midnight,mergeIntervals,shiftOf} from '../lib/model.mjs';
import {readTable} from '../lib/source.mjs';
import {rokuState} from '../server.mjs';
import {screensFor} from '../lib/view.mjs';
const now=new Date('2026-12-01T15:00:00Z');
const row=(extra={})=>({id:'a',tipo:'usinagem',maquina:'m',inicio:'2026-12-01T10:00:00Z',fim:'2026-12-01T11:00:00Z',quantidade:100,qtd_refugo:5,unidade:'PC',...extra});
const raw=rows=>({apontamentos:rows,maquinas:[{id:'m',nome:'Serra Doppia'}],paradas:[],pedidos:[],sucata:[]});
test('calendário de Brasília: dia, semana e virada de ano',()=>{
  assert.equal(dayKey('2026-12-01T02:59:00Z'),'2026-11-30');
  assert.equal(new Date(midnight('2026-12-01')).toISOString(),'2026-12-01T03:00:00.000Z');
  assert.equal(calendar(now).week,'2026-11-30');
  assert.equal(calendar(new Date('2027-01-01T12:00:00Z')).week,'2026-12-28');
});
test('produção do dia, semana e mês sem misturar PC com KG',()=>{
  const r=raw([row(),row({id:'b',unidade:'KG',quantidade:20,qtd_refugo:0}),row({id:'c',inicio:'2026-11-30T10:00Z',fim:'2026-11-30T11:00Z',quantidade:300})]);
  const d=buildDashboard(r,{now});
  assert.equal(d.daily.units.find(t=>t.unit==='PC').good,100);
  assert.equal(d.weekly.units.find(t=>t.unit==='PC').good,400);
  assert.equal(d.monthly.units.find(t=>t.unit==='KG').good,20);
  assert.equal(d.monthly.machines.length,1);
  assert.equal(d.monthly.productiveHours,1);
});
test('intervalos simultâneos não duplicam horas ou produtividade',()=>{
  const d=buildDashboard(raw([row(),row({id:'b',quantidade:100})]),{now});
  assert.equal(d.daily.productiveHours,1);
  assert.equal(d.daily.units[0].productivity,200);
  assert.deepEqual(mergeIntervals([[1,4],[2,6],[7,8]]),[[1,6],[7,8]]);
});
test('unidade: registro tem prioridade; pedido seguro vincula; ambiguidade permanece pendente',()=>{
  const r=raw([row({unidade:null,ordem_trabalho:'O1',produto:'P'}),row({id:'b',unidade:null,produto:'X'}),row({id:'c',unidade:'KG',produto:'P'})]);
  r.pedidos=[{id:'p',pedido_seq:'O1',produto:'P',unidade:'PÇ'},{id:'p2',produto:'X',unidade:'PC'},{id:'p3',produto:'X',unidade:'KG'}];
  const d=buildDashboard(r,{now});
  assert.equal(d.sourceIssues.inferredUnits,1);assert.equal(d.sourceIssues.missingUnits,1);
  assert.equal(d.daily.units.find(t=>t.unit==='KG').good,100);
});
test('parada que atravessa meia-noite é repartida por período e futura é ignorada',()=>{
  const r=raw([]);r.paradas=[{id:'s',maquina:'Serra Doppia',inicio:'2026-12-01T02:00Z',fim:'2026-12-01T04:00Z',motivo_parada:'Setup',tipo_parada:'setup'},
    {id:'s2',maquina:'m',inicio:'2026-12-02T10:00Z',fim:'2026-12-02T11:00Z'}];
  const d=buildDashboard(r,{now});assert.equal(d.daily.stopHours,1);assert.equal(d.weekly.stopHours,2);assert.equal(d.daily.setupHours,1);assert.equal(d.sourceIssues.futureStops,1);
});
test('qualidade separa refugo de processo e sucata ativa posterior',()=>{
  const r=raw([row()]);r.sucata=[{apontamento_id:'a',quantidade_sucateada:10,status:'ativo',unidade:'PC',created_at:'2026-12-01T12:00Z'},
    {apontamento_id:'a',quantidade_sucateada:20,status:'estornado',unidade:'PC',created_at:'2026-12-01T12:00Z'}];
  const d=buildDashboard(r,{now});assert.equal(d.daily.units[0].postScrap,10);assert.equal(d.daily.units[0].net,90);assert.equal(d.daily.units[0].gross,105);
});
test('dados ausentes, futuros e inválidos não viram produtividade inventada',()=>{
  const r=raw([row({fim:null}),row({id:'b',inicio:'2026-12-02T12:00Z',fim:'2026-12-02T13:00Z'}),row({id:'c',quantidade:-2}),row({id:'d',quantidade:null})]);
  const d=buildDashboard(r,{now});assert.equal(d.daily.records,1);assert.equal(d.daily.units[0].productivity,null);assert.equal(d.sourceIssues.futureProduction,1);assert.equal(d.sourceIssues.invalidQuantities,2);
});
test('embalagem e outras etapas não entram na produção exclusiva da Usinagem',()=>{
  const r=raw([row(),row({id:'b',tipo:'embalagem'}),row({id:'c',exp_stage:'para-embarque'}),row({id:'d',exp_unidade:'embalagem'})]);
  assert.equal(buildDashboard(r,{now}).daily.records,1);
});
test('carteira conta saldo positivo e não interpreta todo status pendente como produção faltante',()=>{
  const r=raw([]);r.pedidos=[{id:'1',status:'pendente',saldo_a_prod:10,unidade:'PC',dt_fatura:'2026-11-30'},
    {id:'2',status:'pendente',saldo_a_prod:0,unidade:'KG'},{id:'3',status:'concluido',saldo_a_prod:10,unidade:'PC'},
    {id:'4',status:'aberto',saldo_a_prod:20,unidade:'KG',dt_fatura:'2026-12-03'}];
  const d=buildDashboard(r,{now});assert.equal(d.backlog.toProduce,2);assert.equal(d.backlog.overdue,1);assert.equal(d.backlog.units.length,2);
});
test('paginação segue Content-Range mesmo com limite de resposta menor que o solicitado',async()=>{
  let calls=0;const d=await readTable({supabaseUrl:'https://test.supabase.co',publishableKey:'public'},'maquinas',{},
    {pageSize:500,fetcher:async url=>{calls++;const offset=Number(url.searchParams.get('offset'));return new Response(JSON.stringify(offset===0?[{id:'1'},{id:'2'}]:[{id:'3'}]),{headers:{'content-range':`${offset}-${offset===0?1:2}/3`}});}});
  assert.equal(d.length,3);assert.equal(calls,2);
});
test('falha ou total mudando na paginação cancela a publicação incompleta',async()=>{
  let i=0;await assert.rejects(()=>readTable({supabaseUrl:'https://test.supabase.co'},'maquinas',{}, {fetcher:async()=>new Response(JSON.stringify([{id:String(i++)}]),{headers:{'content-range':`0-0/${i===1?3:4}`}})}),/mudou/);
});
test('programação exclusiva: apenas Usinagem, PPR desligado e revisão muda na falha',()=>{
  const p={revision:1,createdAt:now.toISOString(),generation:'g1234567890123',files:[{id:'diaria',title:'Diária'}]};
  const c={primaryUrl:'http://192.168.0.122:8788',tvIp:'192.168.0.148',slideSeconds:25,refreshSeconds:300};
  const a=rokuState(p,c,{now}), b=rokuState(p,c,{now,error:'offline'});
  assert.equal(a.payload.stations[0].areaId,'usinagem');assert.equal(a.payload.ppr.enabled,false);
  assert.deepEqual(a.payload.urls[0].stationIds,['station-usinagem']);assert.notEqual(a.revision,b.revision);assert.equal(b.payload.alerts.length,1);
});
test('todas as máquinas aparecem em páginas de cinco sem serem descartadas',()=>{
  const r=raw(Array.from({length:12},(_,i)=>row({id:String(i),maquina:`m${i}`})));
  const model=buildDashboard(r,{now}),screens=screensFor(model);
  assert.deepEqual(screens.filter(s=>s.id.startsWith('maquinas')).map(s=>s.id),['maquinas','maquinas-2','maquinas-3']);
  assert.equal(model.monthly.machines.length,12);
});
test('kg e kg/h usam peso linear e comprimento acabado do registro, sem contar peças como quilos',()=>{
  const r=raw([row({produto:'TR0039171430NCNI',comprimento_acabado_mm:1430,quantidade:100})]);
  r.ferramentas=[{ferramenta:'TR-0039',peso_linear:0.205,comprimento_mm:null,ativo:true}];
  const d=buildDashboard(r,{now});
  assert.equal(d.daily.measures.PC.quantity,100);
  assert.ok(Math.abs(d.daily.measures.KG.quantity-29.315)<1e-9);
  assert.ok(Math.abs(d.daily.measures.KG.productivity-29.315)<1e-9);
  assert.equal(d.daily.measures.KG.estimated,1);
});
test('kg apontados e conversões não duplicam a produção; peças equivalentes são identificadas',()=>{
  const r=raw([row({id:'a',produto:'TG2012561000NCNV',unidade:'PC',quantidade:100}),row({id:'b',produto:'TG2012561000NCNV',unidade:'KG',quantidade:10})]);
  r.ferramentas=[{ferramenta:'TG-2012',peso_linear:0.5,comprimento_mm:1000}];
  const d=buildDashboard(r,{now});
  assert.equal(d.daily.measures.KG.quantity,60);assert.equal(d.daily.measures.PC.quantity,120);
  assert.equal(d.daily.measures.KG.productivity,60);assert.equal(d.daily.measures.PC.estimated,1);
});
test('peso ausente ou conflitante fica pendente, sem reduzir artificialmente a produtividade válida',()=>{
  const r=raw([row({id:'a',produto:'TG2012561000NCNV',quantidade:100}),row({id:'b',produto:'TR0039171430NCNI',quantidade:200,inicio:'2026-12-01T11:00:00Z',fim:'2026-12-01T12:00:00Z'})]);
  r.ferramentas=[{ferramenta:'TG-2012',peso_linear:0.5,comprimento_mm:1000},{ferramenta:'TR-0039',peso_linear:0.2},{ferramenta:'TR-0039',peso_linear:0.3}];
  const d=buildDashboard(r,{now});
  assert.equal(d.daily.measures.KG.quantity,50);assert.equal(d.daily.measures.KG.productivity,50);
  assert.equal(d.daily.measures.KG.missing,1);assert.equal(d.daily.measures.KG.partial,true);
});
test('mesmo palete em vários apontamentos conta uma vez e rack de entrada não conta',()=>{
  const r=raw([row({rack_acabado:'USI-10',rack_finalizado:false}),row({id:'b',rack_acabado:'USI-10',rack_finalizado:true}),row({id:'c',rack_ou_pallet:'MP-10'})]);
  r.paletes=[row({id:'old',inicio:'2026-11-30T10:00:00Z',fim:'2026-11-30T11:00:00Z',rack_acabado:'USI-10',rack_finalizado:false}),...r.apontamentos];
  const d=buildDashboard(r,{now});assert.equal(d.daily.pallets.generated,0);assert.equal(d.daily.pallets.finished,1);assert.equal(d.weekly.pallets.generated,1);
});
test('turnos seguem Brasília e a madrugada pertence ao Turno C do dia operacional anterior',()=>{
  assert.deepEqual(shiftOf('2026-12-01T03:30:00Z'),{id:'TC',day:'2026-11-30'});
  assert.deepEqual(shiftOf('2026-12-01T09:30:00Z'),{id:'TB',day:'2026-12-01'});
  assert.equal(shiftOf('2026-12-01T19:10:59Z').id,'TB');assert.equal(shiftOf('2026-12-01T19:11:00Z').id,'TC');assert.deepEqual(shiftOf('2026-12-02T04:20:59Z'),{id:'TC',day:'2026-12-01'});assert.equal(shiftOf('2026-12-02T04:21:00Z').id,null);assert.equal(shiftOf('2026-12-01T08:00:00Z').id,null);
});
test('comparativo usa sete dias operacionais encerrados e identifica a produtividade maior',()=>{
  const r=raw([row({id:'b',operador:'B',inicio:'2026-11-30T10:00:00Z',fim:'2026-11-30T11:00:00Z',quantidade:100}),
    row({id:'c',operador:'C',inicio:'2026-11-30T20:00:00Z',fim:'2026-11-30T21:00:00Z',quantidade:200}),row({id:'current',quantidade:9999})]);
  const d=buildDashboard(r,{now});assert.deepEqual(d.shiftComparison.leaders.piecesPerHour.names,['Turno C']);
  assert.equal(d.shiftComparison.shifts[0].measures.PC.quantity,100);assert.equal(d.shiftComparison.operators[0].name,'C');
});
test('prioridades mostram cliente, medidas e quantidade apontada somente para o pedido/item correto',()=>{
  const r=raw([row({produto:'TR0039171430NCNI',ordem_trabalho:'O1',quantidade:100}),row({id:'b',produto:'TR0039171430NCNI',ordem_trabalho:'O2',quantidade:900})]);
  r.pedidos=[{id:'order-1',pedido_seq:'O1',cliente:'CLIENTE A',produto:'TR0039171430NCNI',item_perfil:'TR0039176590NANV',unidade:'PC',qtd_pedido:500,saldo_a_prod:400,dt_fatura:'2026-12-02'}];
  const p=buildDashboard(r,{now}).backlog.next[0];assert.equal(p.client,'CLIENTE A');assert.equal(p.reported,100);assert.equal(p.ordered,500);
  assert.equal(p.longLength,6590);assert.equal(p.finishedLength,1430);assert.equal(p.tool,'TR-0039');assert.equal(p.dueSource,'dt_fatura');
});

test('contribuições dos turnos fecham com o total de cada período e mantêm o calendário dos cards',()=>{
 const source=raw([
 row({id:'b',inicio:'2026-12-02T10:00Z',fim:'2026-12-02T11:00Z',quantidade:100}),
 row({id:'c',inicio:'2026-12-02T03:30Z',fim:'2026-12-02T04:00Z',quantidade:50}),
 row({id:'off',inicio:'2026-12-02T08:00Z',fim:'2026-12-02T08:30Z',quantidade:25}),
 row({id:'kb',inicio:'2026-12-02T10:00Z',fim:'2026-12-02T11:00Z',unidade:'KG',quantidade:40}),
 row({id:'kc',inicio:'2026-12-02T20:00Z',fim:'2026-12-02T21:00Z',unidade:'KG',quantidade:60}),
 row({id:'prevmonth',inicio:'2026-11-30T10:00Z',fim:'2026-11-30T11:00Z',quantidade:300}),
 row({id:'prevday',inicio:'2026-12-01T20:00Z',fim:'2026-12-01T21:00Z',quantidade:200})]);
 const d=buildDashboard(source,{now:new Date('2026-12-02T23:00Z')});
 for(const period of [d.daily,d.weekly,d.monthly])for(const u of ['PC','KG']){
  assert.equal(period.shifts.reduce((n,s)=>n+(s.measures[u].quantity||0),0),period.measures[u].quantity);
  assert.ok(Math.abs(period.shifts.reduce((n,s)=>n+(s.shares[u]||0),0)-100)<1e-8);
 }
 assert.equal(d.daily.shifts.find(s=>s.id==='TC').measures.PC.quantity,50);
 assert.equal(d.daily.shifts.find(s=>s.id==='TB').shares.KG,40);
 assert.equal(d.daily.shifts.find(s=>s.id===null).measures.PC.quantity,25);
 assert.equal(d.weekly.measures.PC.quantity,675);assert.equal(d.monthly.measures.PC.quantity,375);
});
test('contribuição sem peso conhecido ou total zero não inventa percentuais',()=>{
 const d=buildDashboard(raw([row()]),{now});assert.equal(d.daily.shifts[0].shares.KG,null);assert.equal(d.daily.shifts[1].shares.PC,0);
 const empty=buildDashboard(raw([]),{now});assert.ok(empty.daily.shifts.every(s=>s.shares.PC===null&&s.shares.KG===null));
});
