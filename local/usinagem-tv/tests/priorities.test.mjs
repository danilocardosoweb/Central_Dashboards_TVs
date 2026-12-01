import test from 'node:test';
import assert from 'node:assert/strict';
import {applyPriorities} from '../lib/priorities.mjs';
import {defaults,validateSettings} from '../lib/control.mjs';
const candidates=[{id:'a',due:'2026-12-10'},{id:'b',due:'2026-12-02'},{id:'c',due:null}];
const model={backlog:{candidates,next:[],toProduce:3}};
test('prioridades manuais seguem a ordem escolhida, incluem pedido sem data e não completam a lista automaticamente',()=>{
 const result=applyPriorities(model,{priorityMode:'manual',priorityOrder:['c','a','excluido']});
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
