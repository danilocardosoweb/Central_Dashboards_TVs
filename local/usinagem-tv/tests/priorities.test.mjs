import test from 'node:test';
import assert from 'node:assert/strict';
import {isAutomaticallyFulfilled,applyPriorities} from '../lib/priorities.mjs';
import {defaults,validateSettings} from '../lib/control.mjs';
const candidates=[{id:'a',due:'2026-12-10'},{id:'b',due:'2026-12-02'},{id:'c',due:null}];
const model={backlog:{candidates,next:[],toProduce:3}};
test('prioridades manuais seguem a ordem escolhida, incluem pedido sem data e não completam a lista automaticamente',()=>{
 const result=applyPriorities(model,{priorityMode:'manual',prioritySort:'manual',priorityOrder:['c','a','excluido']});
 assert.deepEqual(result.backlog.next.map(o=>o.id),['c','a']);assert.equal(result.backlog.priorityMode,'manual');assert.equal(model.backlog.next.length,0);
 assert.equal(applyPriorities(model,{priorityMode:'manual',priorityOrder:[]}).backlog.next.length,0);
});
test('voltar ao automático ordena por data e preserva a seleção manual',()=>{
 const settings={priorityMode:'auto',priorityOrder:['a','c']};
 assert.deepEqual(applyPriorities(model,settings).backlog.next.map(o=>o.id),['b','a']);assert.deepEqual(settings.priorityOrder,['a','c']);
});
test('programação valida modo, duplicidades e limites das prioridades',()=>{
 assert.deepEqual(validateSettings({...defaults(),priorityMode:'manual',priorityOrder:['a','c']}).priorityOrder,['a','c']);
 for(const invalid of [{priorityMode:'x'},{priorityOrder:['a','a']},{priorityOrder:['']},{priorityOrder:Array.from({length:101},(_,i)=>String(i))}])assert.throws(()=>validateSettings({...defaults(),...invalid}),/prioridades/);
});
test('atendido fica fora da TV nos dois modos, mesmo com saldo; restaurar volta a permitir a exibição',()=>{
 for(const priorityMode of ['manual','auto']){
  const settings={...defaults(),priorityMode,priorityOrder:['a','b'],priorityDone:['a']};
  const hidden=applyPriorities(model,settings);
  assert.deepEqual(hidden.backlog.next.map(o=>o.id),['b']);
  assert.equal(hidden.backlog.candidates.length,3,'Carteira original deve continuar disponível para restaurar.');
  assert.ok(applyPriorities(hidden,{...settings,priorityDone:[]}).backlog.next.some(o=>o.id==='a'));
 }
 assert.throws(()=>validateSettings({...defaults(),priorityDone:['a','a']}),/atendidos/);
});

test('quantidade igual ou superior atende automaticamente, sem aceitar parcial, estimativa ou unidade desconhecida',()=>{
 const order={id:'exact',unit:'PC',ordered:100,reported:100,reportedPartial:false,reportedEstimated:false,due:'2026-12-03'};
 assert.ok(isAutomaticallyFulfilled(order));assert.ok(isAutomaticallyFulfilled({...order,reported:101}));
 for(const extra of [{reported:99},{ordered:0},{reportedPartial:true},{reportedEstimated:true},{unit:'N/I'},{reported:null}])assert.equal(isAutomaticallyFulfilled({...order,...extra}),false);
 for(const priorityMode of ['manual','auto']){
  const m={backlog:{candidates:[order,{...order,id:'pending',reported:50}],next:[]}};
  const result=applyPriorities(m,{priorityMode,priorityOrder:['exact','pending']});
  assert.deepEqual(result.backlog.next.map(o=>o.id),['pending']);assert.equal(result.backlog.candidates[0].autoFulfilled,true);
 }
});


test('prioridades por data usam pedido/item numérico no empate, com sem data no final',()=>{
 const rows=[{id:'a',due:'2026-12-02',order:'87951/100'},{id:'b',due:'2026-12-01',order:'87951/20'},{id:'c',due:'2026-12-01',order:'87951/10'},{id:'d',due:'2026-12-01',order:'87949/60'},{id:'e',due:null,order:'1/1'}];
 const model={backlog:{candidates:rows,next:[]}};
 const result=applyPriorities(model,{priorityMode:'manual',priorityOrder:['e','a','b','c','d']});assert.deepEqual(result.backlog.next.map(o=>o.id),['d','c','b','a','e']);
 assert.deepEqual(applyPriorities(model,{priorityMode:'auto'}).backlog.next.map(o=>o.id),['d','c','b','a']);
 assert.throws(()=>validateSettings({...defaults(),prioritySort:'desc'}),/Ordenação/);
});
