import test from 'node:test';
import assert from 'node:assert/strict';
import {handleUsinagemProxy} from '../server/usinagem-proxy.mjs';
test('Usinagem proxy usa somente destinos fixos e preserva o conflito de revisão',async()=>{
  let output;await handleUsinagemProxy({method:'GET',headers:{host:'localhost:8787'}},{},new URL('http://local/api/usinagem-tv/control'),(_r,status,body)=>{output={status,body};},{fetcher:async u=>{assert.equal(u,'http://127.0.0.1:8788/api/control');return new Response(JSON.stringify({error:'Conflito'}),{status:409});}});
  assert.equal(output.status,409);
});
test('Usinagem proxy bloqueia origem externa ao salvar e não aceita URL arbitrária',async()=>{
  let code;await handleUsinagemProxy({method:'PUT',headers:{host:'localhost:8787',origin:'https://externo.invalid'}},{},new URL('http://local/api/usinagem-tv/control'),(_r,status)=>{code=status;});assert.equal(code,403);
  await handleUsinagemProxy({method:'GET',headers:{}},{},new URL('http://local/api/usinagem-tv/http://externo.invalid'),(_r,status)=>{code=status;});assert.equal(code,404);
});
