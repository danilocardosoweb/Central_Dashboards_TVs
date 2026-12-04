import {test} from 'node:test';
import assert from 'node:assert/strict';
import {screensFor,renderScreen,priorityProgress} from '../lib/view.mjs';
import {buildDashboard} from '../lib/model.mjs';
import {applyPriorities} from '../lib/priorities.mjs';
test('prioridades paginam de cinco em cinco sem perder pedidos nos dois formatos',()=>{
 const base=buildDashboard({apontamentos:[],maquinas:[],paradas:[],pedidos:[],sucata:[]},{});
 for(const readingMode of ['readable','standard']){const next=Array.from({length:11},(_,i)=>({id:String(i),client:'Cliente '+i,order:'87951/'+i,tool:'TR-0073',due:'2026-12-08',unit:'PC',ordered:5500,reported:100,longLength:5892,finishedLength:729}));const model={...base,readingMode,backlog:{...base.backlog,next,prioritySort:'due-order'}};const pages=screensFor(model).filter(s=>s.id.startsWith('carteira'));assert.equal(pages.length,3);assert.deepEqual(pages.map(s=>(renderScreen(model,s.id).match(/class="priority-client"/g)||[]).length),[5,5,1]);assert.ok(renderScreen(model,'carteira-3').includes('87951/10'));}
});

test('atendimento compara as quantidades na unidade do pedido e sinaliza estimativas',()=>{
 const item={ordered:5500,reported:2970,unit:'PC'};
 assert.deepEqual(priorityProgress(item),{percent:54,bar:54,uncertain:false});
 assert.deepEqual(priorityProgress({...item,ordered:5000,reported:6000,reportedEstimated:true}),{percent:120,bar:100,uncertain:true});
 assert.equal(priorityProgress({...item,reported:0}).percent,0);
 assert.equal(priorityProgress({...item,ordered:0}),null);
 assert.equal(priorityProgress({...item,unit:'N/I'}),null);
 assert.equal(priorityProgress({...item,reported:null}),null);
 const model=buildDashboard({apontamentos:[],maquinas:[],paradas:[],pedidos:[],sucata:[]},{});
 const markup=renderScreen({...model,backlog:{...model.backlog,next:[item,{...item,reportedPartial:true}]}},'carteira');
 assert.match(markup,/54%/);
 assert.match(markup,/54%\*/);
 assert.match(markup,/Qtd\.<br>apontada/);
});

test('distingue lista manual vazia de itens nao encontrados na carteira',()=>{
 const model=buildDashboard({apontamentos:[],maquinas:[],paradas:[],pedidos:[],sucata:[]},{});
 const missing=applyPriorities(model,{priorityMode:'manual',priorityOrder:['antigo']});
 assert.match(renderScreen(missing,'carteira'),/Revise a seleção na Central/);
 assert.match(renderScreen(applyPriorities(model,{priorityMode:'manual',priorityOrder:[]}),'carteira'),/Selecione os pedidos/);
});

test('destaca somente o ultimo apontamento positivo de usinagem, sem reordenar prioridades',()=>{
 const product='TR0073160797NCNV',now=new Date('2026-12-04T16:00:00Z');
 const a={id:'a',pedido_seq:'100/10',cliente:'Cliente A',produto:product,unidade:'PC',saldo_a_prod:100,qtd_pedido:100,dt_fatura:'2026-12-04',status:'pendente'};
 const b={...a,id:'b',pedido_seq:'100/20',dt_fatura:'2026-12-05'};
 const base={tipo:'usinagem',produto:product,unidade:'PC',quantidade:10};
 const rows=[
   {...base,id:'1',pedido_id:'a',ordem_trabalho:'100/10',inicio:'2026-12-04T10:00:00Z',fim:'2026-12-04T10:30:00Z'},
   {...base,id:'2',pedido_id:'id-antigo',ordem_trabalho:'100/20',inicio:'2026-12-04T11:00:00Z',fim:'2026-12-04T11:30:00Z'},
   {...base,id:'3',pedido_id:'a',exp_unidade:'embalagem',inicio:'2026-12-04T12:00:00Z',fim:'2026-12-04T12:30:00Z'},
   {...base,id:'4',pedido_id:'a',quantidade:0,inicio:'2026-12-04T13:00:00Z',fim:'2026-12-04T13:30:00Z'},
 ];
 const model=buildDashboard({pedidos:[a,b],apontamentos:rows},{now});
 assert.deepEqual(model.backlog.latestActivity,{id:'b',at:'2026-12-04T11:30:00.000Z'});
 assert.deepEqual(model.backlog.next.map(o=>o.id),['a','b']);
 const html=renderScreen(model,'carteira');
 assert.match(html,/<tr class="priority-current"><td class="priority-client">Cliente A<\/td><td class="priority-number">100\/20/);
 assert.equal((html.match(/class="priority-current"/g)||[]).length,1);
 const outro=applyPriorities(model,{priorityMode:'manual',priorityOrder:['a']});
 assert.doesNotMatch(renderScreen(outro,'carteira'),/class="priority-current"/);
});

test('nao retrocede o destaque quando o apontamento mais recente nao tem pedido identificavel',()=>{
 const product='TR0073160797NCNV',pedido={id:'a',pedido_seq:'100/10',produto:product,unidade:'PC',saldo_a_prod:100,qtd_pedido:100,dt_fatura:'2026-12-04'};
 const row={tipo:'usinagem',produto:product,unidade:'PC',quantidade:10};
 const model=buildDashboard({pedidos:[pedido],apontamentos:[
   {...row,id:'1',pedido_id:'a',inicio:'2026-12-04T13:00:00Z'},
   {...row,id:'2',inicio:'2026-12-04T14:00:00Z'},
 ]},{now:new Date('2026-12-04T16:00:00Z')});
 assert.equal(model.backlog.latestActivity,null);
 assert.doesNotMatch(renderScreen(model,'carteira'),/class="priority-current"/);
});
