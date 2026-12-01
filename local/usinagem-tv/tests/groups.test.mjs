import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import os from 'node:os';
import {test} from 'node:test';
import {defaultGroups,validateGroups,groupedPlan,groupCatalog} from '../lib/groups.mjs';
import {ControlStore,defaults,playlist} from '../lib/control.mjs';
const anchor='2026-12-01T12:00:00.000Z';
const plan={items:[{screenId:'diaria',duration:23},{screenId:'diaria-2',duration:17},{screenId:'carteira',duration:30},{screenId:'carteira-2',duration:31},{screenId:'mensal',duration:19},{id:'portal-alert1',source:'alert',duration:20}],alerts:[{id:'alert1'},{id:'banner1'}],banners:[{id:'banner1'}]};
const config={...defaultGroups(),enabled:true};
const at=seconds=>new Date(Date.parse(anchor)+seconds*1000);
test('grupos alternam 10/5 minutos e repetem sem mudar a duração das telas',()=>{
 for(const second of [0,599,900,1499]){const active=groupedPlan(plan,config,anchor,at(second));assert.equal(active.group.id,'focus');assert.deepEqual(active.items.map(i=>i.screenId),['diaria','carteira','carteira-2']);assert.deepEqual(active.items.map(i=>i.duration),[23,30,31]);assert.deepEqual(active.banners,[]);}
 for(const second of [600,899,1500]){const active=groupedPlan(plan,config,anchor,at(second));assert.equal(active.group.id,'others');assert.deepEqual(active.items.map(i=>i.screenId||i.id),['diaria-2','mensal','portal-alert1']);assert.deepEqual(active.alerts.map(a=>a.id),['alert1','banner1']);}
 assert.equal(groupedPlan(plan,config,anchor,at(1)).group.token,groupedPlan(plan,config,anchor,at(599)).group.token);
 assert.notEqual(groupedPlan(plan,config,anchor,at(0)).group.token,groupedPlan(plan,config,anchor,at(900)).group.token);
});
test('grupo só usa conteúdo global habilitado, pula vazios e mantém seleção geral se nenhum for viável',()=>{
 const partial={items:[{screenId:'mensal',duration:19}],alerts:[],banners:[]};
 assert.equal(groupedPlan(partial,config,anchor,at(0)).group.id,'others');
 assert.equal(groupedPlan(partial,config,anchor,at(0)).group.skipped,1);
 const absent={enabled:true,groups:[config.groups[0]]};assert.equal(groupedPlan(partial,absent,anchor,at(0)).group.fallback,true);
 assert.deepEqual(groupedPlan(plan,defaultGroups(),anchor,at(1)).items,plan.items);
 const catalog=groupCatalog(plan);assert.ok(catalog.some(i=>i.key==='family:carteira'));assert.ok(catalog.some(i=>i.key==='screen:carteira-2'));
});
test('validação limita grupos e armazenamento conserva a âncora em alterações dos segundos e reinícios',async()=>{
 assert.throws(()=>validateGroups({...config,groups:[{...config.groups[0],minutes:0}]}));
 assert.throws(()=>validateGroups({...config,groups:[{...config.groups[0],members:[]}]}));
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'usi-groups-'));
 try{let store=new ControlStore(dir,{});const saved=await store.save({revision:0,settings:{...defaults(),viewGroups:config}});store=new ControlStore(dir,{});const next=await store.save({revision:1,settings:{...saved.settings,slideSeconds:35}});assert.equal(next.groupStartedAt,saved.groupStartedAt);assert.equal((await store.read()).settings.slideSeconds,35);}finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('páginas adicionais herdam exclusão e duração base, com substituição individual explícita',()=>{
 const publication={generation:'test',files:[{id:'diaria'},{id:'diaria-2'},{id:'oee'},{id:'oee-2'}]};const settings={...defaults(),durations:{diaria:35}};
 const first=playlist(publication,{primaryUrl:'http://localhost'},settings);assert.deepEqual(first.items.map(i=>i.screenId),['diaria','diaria-2']);assert.deepEqual(first.items.map(i=>i.duration),[35,35]);
 settings.enabled['diaria-2']=false;assert.equal(playlist(publication,{primaryUrl:'http://localhost'},settings).items.length,1);
});
