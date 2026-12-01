import test from 'node:test';
import assert from 'node:assert/strict';
import {dueInfo,orderByDate} from '../web/ui/usinagem-priorities.mjs';
test('previsão mostra data brasileira completa e diferença por dia de calendário',()=>{
 assert.deepEqual(dueInfo('2026-12-01','2026-12-01'),{date:'01/12/2026',days:0,status:'Previsto para hoje',tone:'today'});
 assert.equal(dueInfo('2026-11-30','2026-12-01').status,'1 dia em atraso');
 assert.equal(dueInfo('2027-01-01','2026-12-31').status,'Em 1 dia');
 for(const value of [null,'','2026-02-30','<script>'])assert.equal(dueInfo(value,'2026-12-01').tone,'missing');
});
test('lista ordena pelas datas e deixa pedidos sem data no final, sem mudar a ordem manual',()=>{
 const rows=[{id:'none'},{id:'later',due:'2026-12-20'},{id:'earlier',due:'2026-12-01'}];
 assert.deepEqual(orderByDate(rows).map(o=>o.id),['earlier','later','none']);
 assert.deepEqual(orderByDate(rows,'desc').map(o=>o.id),['later','earlier','none']);
 assert.deepEqual(rows.map(o=>o.id),['none','later','earlier']);
});
