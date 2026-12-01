import assert from 'node:assert/strict';
import {test} from 'node:test';
import {trendAverage} from '../lib/view.mjs';
const period=(value,partial=false)=>({records:1,measures:{PC:{quantity:value,partial},KG:{quantity:value===null?null:value/10,partial}}});
test('média de evolução inclui os dias zerados e separa peças de kg',()=>{
 const items=[period(10440),period(11874),period(15346),{records:0},{records:0},period(17246),period(5156)];
 assert.equal(trendAverage(items,'PC').average,60062/7);assert.ok(Math.abs(trendAverage(items,'KG').average-6006.2/7)<1e-9);assert.equal(trendAverage(items,'PC').count,7);
});
test('valor desconhecido não vira zero; média parcial e ausência total são explícitas',()=>{
 const items=[period(100),period(null,true),{records:0}];assert.deepEqual(trendAverage(items,'PC'),{average:50,count:2,total:3,partial:true});assert.equal(trendAverage([period(null)],'PC').average,null);assert.equal(trendAverage([{records:0},{records:0}],'PC').average,0);assert.equal(trendAverage([],'PC').average,null);
});
