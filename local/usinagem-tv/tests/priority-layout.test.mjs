import {test} from 'node:test';
import assert from 'node:assert/strict';
import {screensFor,renderScreen} from '../lib/view.mjs';
import {buildDashboard} from '../lib/model.mjs';
test('prioridades paginam de cinco em cinco sem perder pedidos nos dois formatos',()=>{
 const base=buildDashboard({apontamentos:[],maquinas:[],paradas:[],pedidos:[],sucata:[]},{});
 for(const readingMode of ['readable','standard']){const next=Array.from({length:11},(_,i)=>({id:String(i),client:'Cliente '+i,order:'87951/'+i,tool:'TR-0073',due:'2026-12-08',unit:'PC',ordered:5500,reported:100,longLength:5892,finishedLength:729}));const model={...base,readingMode,backlog:{...base.backlog,next,prioritySort:'due-order'}};const pages=screensFor(model).filter(s=>s.id.startsWith('carteira'));assert.equal(pages.length,3);assert.deepEqual(pages.map(s=>(renderScreen(model,s.id).match(/class="priority-client"/g)||[]).length),[5,5,1]);assert.ok(renderScreen(model,'carteira-3').includes('87951/10'));}
});
