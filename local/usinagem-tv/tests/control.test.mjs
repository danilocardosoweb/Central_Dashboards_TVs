import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {ControlStore,defaults,validateSettings,playlist,selectedPpr} from '../lib/control.mjs';
const config={slideSeconds:25,primaryUrl:'http://localhost:8788'};
const publication={generation:'g1234567890123',files:[{id:'diaria',title:'Diária'},{id:'semanal',title:'Semanal'}]};
test('programação persiste tempos por tela e protege alterações concorrentes',async()=>{
  const parent=os.tmpdir(),dir=await fs.mkdtemp(path.join(parent,'usi-control-'));
  try{const store=new ControlStore(dir,config),initial=await store.read(),settings={...initial.settings,transitionEffect:'fade',slideSeconds:40,durations:{diaria:12}};
    const saved=await store.save({revision:0,settings});assert.equal(saved.revision,1);
    assert.equal((await new ControlStore(dir,config).read()).settings.durations.diaria,12);
    await assert.rejects(()=>store.save({revision:0,settings}),/outra janela/);
  }finally{assert.equal(path.dirname(path.resolve(dir)),path.resolve(parent));await fs.rm(dir,{recursive:true,force:true});}
});
test('tempos e nomes de transição inválidos não são publicados',()=>{
  assert.throws(()=>validateSettings({...defaults(config),slideSeconds:0}),/5 a 300/);
  assert.throws(()=>validateSettings({...defaults(config),durations:{'../arquivo':30}}),/desconhecida/);
  assert.throws(()=>validateSettings({...defaults(config),transitionEffect:'script'}),/inválida/);
});
test('tempos individuais e participação mudam a programação sem recriar as imagens',()=>{
  const plan=playlist(publication,config,{...defaults(config),slideSeconds:40,durations:{diaria:12},enabled:{semanal:false}});
  assert.equal(plan.items.length,1);assert.equal(plan.items[0].duration,12);assert.match(plan.items[0].imageUrl,/diaria.png$/);
});
test('avisos respeitam TV, setor, seleção e período: expirado não reaparece',()=>{
  const now=new Date('2026-12-01T15:00Z'),base={enabled:true,displayMode:'fullscreen',imageUrl:'http://central/aviso.png',start:'2026-11-30T00:00Z',end:'2026-12-02T00:00Z'};
  const central={alerts:[{...base,id:'yes',areaIds:['usinagem'],stationIds:['station-usinagem']},{...base,id:'other',areaIds:['prensas']},{...base,id:'expired',end:'2026-11-30T12:00Z'},{...base,id:'future',start:'2026-12-02T12:00Z'}]};
  const plan=playlist(publication,config,defaults(config),central,x=>x,now);
  assert.deepEqual(plan.alerts.map(a=>a.id),['yes']);
  assert.equal(playlist(publication,config,{...defaults(config),selectedAlertIds:[]},central,x=>x,now).alerts.length,0);
});
test('PPR usa somente imagens prontas, indicadores ativos e o modo configurado na Central',()=>{
  const ppr={enabled:true,renderStatus:'ready',showSummary:true,showIndicators:true,displayMode:'individual',indicators:[{id:'a',enabled:true},{id:'b',enabled:false}],renderedSlides:[{id:'sum',kind:'summary'},{id:'a',kind:'individual',indicatorIds:['a']},{id:'b',kind:'individual',indicatorIds:['b']},{id:'all',kind:'general'}]};
  assert.deepEqual(selectedPpr(ppr).map(s=>s.id),['sum','a']);assert.equal(selectedPpr({...ppr,renderStatus:'pending'}).length,0);
  assert.equal(selectedPpr({...ppr,areaIds:['prensas']}).length,0);
});
test('PPR pode ser retirado individualmente e ter tempo próprio, sem mudar a Central',()=>{
 const central={ppr:{enabled:true,renderStatus:'ready',showSummary:true,renderedSlides:[{id:'summary',title:'Resumo',kind:'summary',imageUrl:'http://central/resumo.png'}]}};
 assert.equal(playlist(publication,config,{...defaults(config),pprEnabled:{summary:false}},central).items.filter(i=>i.source==='ppr').length,0);
 const settings=validateSettings({...defaults(config),pprDurations:{summary:32}});
 assert.equal(playlist(publication,config,settings,central).items.find(i=>i.source==='ppr').duration,32);
 assert.equal(central.ppr.renderedSlides.length,1);
});
