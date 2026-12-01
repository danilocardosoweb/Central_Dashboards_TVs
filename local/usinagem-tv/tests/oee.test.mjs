import test from 'node:test';
import assert from 'node:assert/strict';
import {plannedWindows,idealRate,oeePeriods} from '../lib/oee.mjs';
const now=new Date('2026-12-01T19:10:00Z');
const row={id:'a',produto:'P',unit:'PC',good:90,scrap:10,machineKey:'m',validInterval:true,inicio:'2026-12-01T12:30Z',fim:'2026-12-01T13:30Z'};
const raw={ferramentas:[{codigo:'P',teorico_produtividade_pcs_hora:50,ativo:true}],instrucoes:[]};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('OEE exclui refeições e fim de semana, incluindo madrugada do TC de sexta',()=>{
 const windows=plannedWindows('2026-12-04','2026-12-07',new Date('2026-12-07T03:00Z'));
 assert.equal(windows.length,4);close(windows.reduce((n,[a,b])=>n+(b-a)/60000,0),520+489);
 assert.equal(new Date(windows.at(-1)[1]).toISOString(),'2026-12-05T04:20:00.000Z');
 const elapsed=plannedWindows('2026-12-01','2026-12-02',new Date('2026-12-01T16:00Z'));
 close(elapsed.reduce((n,[a,b])=>n+(b-a)/60000,0),360);
});
test('disponibilidade une paradas; desempenho e qualidade fecham com tempo ideal bom / planejado',()=>{
 const stop={machineKey:'m',inicio:'2026-12-01T13:00Z',fim:'2026-12-01T14:00Z'};
 const p=oeePeriods([row],[stop,stop],new Map(),raw,now).daily;
 close(p.plannedHours,520/60);close(p.stopHours,1);close(p.availability,460/520);close(p.performance,120/460);close(p.quality,.9);close(p.oee,108/520);
 close(p.oee,p.availability*p.performance*p.quality);
});
test('corrigir padrão recalcula o OEE; padrão conflitante ou ausente não inventa taxa',()=>{
 const first=oeePeriods([row],[],new Map(),raw,now).daily;
 const second=oeePeriods([row],[],new Map(),{ferramentas:[{codigo:'P',teorico_produtividade_pcs_hora:100}]},now).daily;
 close(second.oee,first.oee/2);
 const missing=oeePeriods([row],[],new Map(),{},now).daily;
 assert.equal(missing.oee,null);assert.deepEqual(missing.missingProducts,['P']);assert.ok(missing.availability>0);
 assert.equal(idealRate(row,[{codigo:'P',teorico_produtividade_pcs_hora:20},{codigo:'P',teorico_produtividade_pcs_hora:40}]),null);
});
test('sucata ativa reduz peças boas; kg e padrões acima de 100% pedem revisão',()=>{
 const p=oeePeriods([row],[],new Map([['a',10]]),raw,now).daily;close(p.quality,.8);
 assert.equal(oeePeriods([{...row,unit:'KG'}],[],new Map(),raw,now).daily.oee,null);
 const invalid=oeePeriods([row],[],new Map(),{ferramentas:[{codigo:'P',teorico_produtividade_pcs_hora:1}]},now).daily;
 assert.equal(invalid.oee,null);assert.match(invalid.status,/100%/);
});
