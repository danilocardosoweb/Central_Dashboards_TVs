import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createService} from '../server.mjs';
test('falha na fonte preserva publicação e não expõe configuração pela rede',async()=>{
  const parent=os.tmpdir(),dir=await fs.mkdtemp(path.join(parent,'usinagem-test-'));
  const publication={revision:4,createdAt:'2026-12-01T12:00:00Z',generation:'g1234567890123',files:[{id:'diaria',title:'Diária'}],dashboard:{asOf:'2026-12-01T12:00:00Z'}};
  await fs.writeFile(path.join(dir,'publicado.json'),JSON.stringify(publication));
  const config={port:0,refreshSeconds:300,slideSeconds:25,primaryUrl:'http://192.168.0.122:8788',tvIp:'192.168.0.148'};
  const service=await createService(config,{dataDir:dir,centralProvider:false,source:async()=>{throw new Error('Fonte indisponível');}});
  try{
    const port=await service.listen(),origin=`http://127.0.0.1:${port}`;
    const dashboard=await fetch(`${origin}/api/dashboard`).then(r=>r.json());
    assert.equal(dashboard.dashboard.asOf,publication.createdAt);
    assert.equal(dashboard.error,'Fonte indisponível');
    assert.deepEqual(JSON.parse(await fs.readFile(path.join(dir,'publicado.json'),'utf8')),publication);
    const state=await fetch(`${origin}/api/state`).then(r=>r.json());
    assert.equal(state.payload.urls.length,1);assert.equal(state.payload.alerts.length,1);
    assert.equal((await fetch(`${origin}/config.json`)).status,404);
    assert.equal((await fetch(`${origin}/api/refresh`,{method:'POST',headers:{Origin:'http://site-externo.invalid'}})).status,403);
    assert.equal((await fetch(`${origin}/api/tv-status`,{method:'POST',body:JSON.stringify({stationId:'station-default'})})).status,400);
  }finally{await service.close();const target=path.resolve(dir);assert.equal(path.dirname(target),path.resolve(parent));await fs.rm(target,{recursive:true,force:true});}
});
