// Ponto de entrada: inicia a Central local.   Uso: node server/index.mjs
import { lanAddress, loadConfig, writeDefaultConfig } from './config.mjs';
import { createCentral } from './app.mjs';
import { log, conciseError } from './util.mjs';
import {execFile} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {PROJECT_ROOT} from './config.mjs';

writeDefaultConfig();
const config = loadConfig();
const central = createCentral(config);

// Register the dedicated destination without replacing the other TVs or contents.
const existing=await central.store.read();
if(existing?.payload&&(!existing.payload.stations?.some(s=>s.id==='station-usinagem')||existing.payload.urls?.some(u=>u.type==='usinagem-screen'&&u.enabled!==false))){await central.store.update(payload=>{
  const stations=Array.isArray(payload.stations)?[...payload.stations]:[];
  if(!stations.some(s=>s.id==='station-usinagem'))stations.push({id:'station-usinagem',name:'TV Usinagem',areaId:'usinagem',localIp:'192.168.0.148'});
  const areas=Array.isArray(payload.areas)?[...payload.areas]:[];if(!areas.some(a=>a.id==='usinagem'))areas.push({id:'usinagem',name:'Usinagem'});
  const urls=(payload.urls||[]).map(u=>u.type==='usinagem-screen'?{...u,enabled:false}:u);
  return {...payload,stations,areas,urls};
});}

try {
  const port = await central.listen();
  const usinagemStarter=path.resolve(PROJECT_ROOT,'..','usinagem-tv','scripts','start-service.mjs');
  if(fs.existsSync(usinagemStarter))execFile(process.execPath,[usinagemStarter],{windowsHide:true,timeout:15000},error=>{if(error)log('usinagem','Inicie o serviço dedicado da Usinagem pelo seu atalho.');});
  const ip = lanAddress();
  log('central', '==================== CENTRAL DE TVs - VERSÃO LOCAL ====================');
  log('central', `Central (administração):  http://localhost:${port}/   ou   ${config.enderecoPublico || `http://${ip}:${port}`}/`);
  log('central', `Endereço para as TVs Roku: ${config.enderecoPublico || `http://${ip}:${port}`}/api/state`);
  log('central', `Pasta de dados: ${central.dataDir}`);
  const minutes = Number(config.captura?.intervaloAutomaticoMinutos) || 0;
  log('central', minutes > 0 ? `Atualização automática dos dashboards a cada ${minutes} minuto(s).` : 'Atualização dos dashboards: manual (botão "Atualizar agora" na Central).');
} catch (error) {
  if (error?.code === 'EADDRINUSE') log('central', `A porta ${config.porta} já está em uso. Feche a outra Central/servidor de emergência ou mude "porta" no config.json.`);
  else log('central', `Não foi possível iniciar: ${conciseError(error)}`);
  process.exit(1);
}

process.on('unhandledRejection', error => log('erro', conciseError(error)));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await central.close(); process.exit(0); });
