// Two isolated services. A test-only browser bridge substitutes the fixed
// production loopback port; proxy authorization/status has separate unit tests.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright';
import {createService,configuration,ROOT} from '../server.mjs';
import {CentralContent} from '../lib/central-content.mjs';
import {createCentral} from '../../central-tvs-local/server/app.mjs';
import {loadConfig} from '../../central-tvs-local/server/config.mjs';
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'usinagem-portal-qa-'));
const output=path.join(ROOT,'dados','revisao');await fs.mkdir(output,{recursive:true});
let dedicated,central,browser;
try{
  const dataDir=path.join(temp,'tv');await fs.mkdir(dataDir);
  const config=await configuration();config.port=0;
  const contents=new CentralContent(dataDir,config.primaryUrl);
  dedicated=await createService(config,{dataDir,centralProvider:contents});
  const tvBase=`http://127.0.0.1:${await dedicated.listen()}`;config.primaryUrl=tvBase;contents.origin=tvBase;
  const localConfig=loadConfig({CENTRAL_DATA_DIR:path.join(temp,'portal')},path.join(temp,'missing.json'));
  localConfig.porta=0;localConfig.captura.intervaloAutomaticoMinutos=0;
  central=createCentral(localConfig);const base=`http://127.0.0.1:${await central.listen()}`;
  await central.store.update(()=>({urls:[],alerts:[],stations:[{id:'station-usinagem',name:'TV Usinagem',areaId:'usinagem'}],areas:[{id:'usinagem',name:'Usinagem'}],settings:{},ppr:{enabled:false,indicators:[]}}));
  for(let n=0;n<180&&dedicated.status.busy;n++)await new Promise(resolve=>setTimeout(resolve,500));
  assert.equal(dedicated.status.error,null);assert.ok(dedicated.status.publication?.files.length>=8);
  browser=await chromium.launch({headless:true,channel:'chrome'});
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const request=route.request(),url=request.url();
    if(url.startsWith(`${base}/api/usinagem-tv/`)){
      const name=new URL(url).pathname.split('/').pop();
      const response=await fetch(`${tvBase}/api/${name}`,{method:request.method(),headers:request.method()==='PUT'?{'Content-Type':'application/json'}:{},body:request.postData()||undefined});
      return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()});
    }
    return url.startsWith(base)||url.startsWith(tvBase)||url.startsWith('data:')?route.continue():route.abort();
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof openStationSettings==='function');
  await page.evaluate(()=>{openStationSettings();showSettingsSection('usinagem');});await page.locator('[data-save]').waitFor();
  assert.ok(await page.locator('.usi-family').count()>=8);
  assert.doesNotMatch(await page.locator('#usinagemRoot').innerText(),/Aguardando fonte de dados|Fonte de dados não configurada/);
  const priorityInitial=await fetch(`${tvBase}/api/control`).then(r=>r.json());
  await page.locator('[data-usi-tab="priorities"]').click();await page.locator('[data-usi-tab="priorities"]').click();await page.locator('[data-priority-open]').click();
  const priorityIds=priorityInitial.priorityCandidates.filter(o=>!o.autoFulfilled).slice(-2).map(o=>o.id);
  assert.equal(priorityIds.length,2);
  const sample=priorityInitial.priorityCandidates.find(o=>!o.autoFulfilled&&o.client&&o.product);
  await page.locator('[data-priority-client]').selectOption(sample.client);await page.locator('[data-priority-product]').selectOption(sample.product);
  assert.ok(await page.locator('[data-priority-add]').count()>0);
  const matching=priorityInitial.priorityCandidates.filter(o=>o.client===sample.client&&o.product===sample.product).map(o=>o.id);
  const visibleIds=await page.locator('[data-priority-add]').evaluateAll(es=>es.map(e=>e.dataset.priorityAdd));assert.ok(visibleIds.every(id=>matching.includes(id)));
  await page.locator('[data-priority-client]').selectOption('');await page.locator('[data-priority-product]').selectOption('');
  const doneId=priorityInitial.priorityCandidates.find(o=>!o.autoFulfilled).id;
  await page.locator(`[data-priority-done="${doneId}"]`).click();assert.equal(await page.locator(`[data-priority-add="${doneId}"]`).count(),0);
  await page.locator('[data-priority-apply]').click();await page.getByText('Programação salva.',{exact:false}).waitFor();
  for(let i=0;i<80;i++){const row=await fetch(`${tvBase}/api/control`).then(r=>r.json());if(!row.busy){assert.ok(!row.priorityPublishedIds.includes(doneId));break;}await new Promise(r=>setTimeout(r,250));}
  await page.reload({waitUntil:'domcontentloaded'});await page.evaluate(()=>{openStationSettings();showSettingsSection('usinagem');});await page.locator('[data-usi-tab="priorities"]').click();await page.locator('[data-priority-open]').click();
  assert.ok((await fetch(`${tvBase}/api/control`).then(r=>r.json())).settings.priorityDone.includes(doneId));
  assert.equal(await page.locator(`[data-priority-add="${doneId}"]`).count(),0);
  await page.locator('[data-priority-done-details] summary').click();await page.locator(`[data-priority-restore="${doneId}"]`).click();
  assert.equal(await page.locator(`[data-priority-add="${doneId}"]`).count(),1);
  for(const id of priorityIds)await page.locator(`[data-priority-add="${id}"]`).click();
  await page.locator('[data-priority-dialog] [data-priority-tv-sort]').selectOption('manual');await page.locator('[data-priority-up="1"]').click();
  await page.locator('[data-priority-apply]').click();await page.getByText('Programação salva.',{exact:false}).waitFor();
  let priorityState;
  for(let i=0;i<80;i++){priorityState=await fetch(`${tvBase}/api/control`).then(r=>r.json());if(!priorityState.busy&&priorityState.priorityPublishedMode==='manual')break;await new Promise(r=>setTimeout(r,250));}
  assert.deepEqual(priorityState.priorityPublishedIds,[...priorityIds].reverse());
  assert.equal(priorityState.screens.filter(s=>s.id.startsWith('carteira')).length,1);
  await page.reload({waitUntil:'domcontentloaded'});await page.evaluate(()=>{openStationSettings();showSettingsSection('usinagem');});await page.locator('[data-save]').waitFor();
  assert.equal(await page.locator('[data-priority-mode]').inputValue(),'manual');
  assert.deepEqual((await fetch(`${tvBase}/api/control`).then(r=>r.json())).settings.priorityOrder,[...priorityIds].reverse());
  await page.locator('[data-usi-tab="priorities"]').click();await page.locator('[data-usi-tab="priorities"]').click();await page.locator('[data-priority-open]').click();await page.locator('[data-priority-mode]').selectOption('auto');await page.locator('[data-priority-apply]').click();await page.getByText('Programação salva.',{exact:false}).waitFor();
  for(let i=0;i<80;i++){priorityState=await fetch(`${tvBase}/api/control`).then(r=>r.json());if(!priorityState.busy&&priorityState.priorityPublishedMode==='auto')break;await new Promise(r=>setTimeout(r,250));}
  assert.equal(priorityState.priorityPublishedMode,'auto');
  await page.reload({waitUntil:'domcontentloaded'});await page.evaluate(()=>{openStationSettings();showSettingsSection('usinagem');});await page.locator('[data-save]').waitFor();
  const getControl=()=>fetch(`${tvBase}/api/control`).then(r=>r.json()),before=await getControl(),screen=before.screens[0].id;
  await page.locator('[data-usi-tab="playback"]').click();await page.locator('[data-effect]').selectOption('fade');await page.locator('[data-usi-tab="screens"]').click();await page.locator('[data-content-family="diaria"] summary').click();await page.locator(`[data-screen-duration="${screen}"]`).fill('26');await page.locator(`[data-screen-duration="${screen}"]`).blur();
  const pprId=before.pprScreens[0].id;await page.locator('[data-content-category="ppr"]').click();await page.locator(`[data-ppr-enabled="${pprId}"]`).uncheck();
  await page.locator('[data-save]').click();await page.getByText('Programação salva.',{exact:false}).waitFor();
  const saved=await getControl();assert.equal(saved.settings.transitionEffect,'fade');assert.equal(saved.settings.durations[screen],26);
  const native=await fetch(`${tvBase}/api/state`).then(r=>r.json());assert.equal(native.payload.settings.transitionEffect,'fade');assert.ok(!native.payload.urls.some(i=>i.id===`portal-${pprId}`));assert.equal(native.payload.urls.find(i=>i.id===`usinagem-${screen}`).duration,26);
  const ppr=native.payload.urls.find(i=>i.id.startsWith('portal-'));assert.ok(ppr,'PPR pronto não entrou na programação.');
  const image=await fetch(ppr.rokuImageUrl);assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/png');assert.ok((await image.arrayBuffer()).byteLength>10000);
  await page.reload({waitUntil:'domcontentloaded'});await page.evaluate(()=>{openStationSettings();showSettingsSection('usinagem');});await page.locator('[data-save]').waitFor();
  assert.equal(await page.locator(`[data-ppr-enabled="${pprId}"]`).isChecked(),false);
  assert.equal(await page.locator('[data-effect]').inputValue(),'fade');assert.equal(await page.locator(`[data-screen-duration="${screen}"]`).inputValue(),'26');
  await page.locator('[data-content-category="ppr"]').click();await page.locator(`[data-ppr-enabled="${pprId}"]`).check();
  await page.locator('[data-usi-tab="playback"]').click();await page.locator('[data-effect]').selectOption('slide-left');await page.locator('[data-usi-tab="screens"]').click();await page.locator('[data-content-category="indicators"]').click();if(!await page.locator('[data-content-family="diaria"]').evaluate(e=>e.open))await page.locator('[data-content-family="diaria"] summary').click();await page.locator(`[data-screen-duration="${screen}"]`).fill('25');await page.locator(`[data-screen-duration="${screen}"]`).blur();await page.locator('[data-save]').click();await page.getByText('Programação salva.',{exact:false}).waitFor();
  await page.locator('[data-usi-tab="groups"]').click();await page.locator('[data-groups-enabled]').check();
  assert.equal(await page.locator('[data-group-minutes="0"]').inputValue(),'10');
  assert.equal(await page.locator('[data-group-minutes="1"]').inputValue(),'5');
  await page.locator('[data-save]').click();await page.getByText('Programação salva.',{exact:false}).waitFor();
  const grouped=await getControl();assert.equal(grouped.settings.viewGroups.enabled,true);assert.ok(grouped.groupStartedAt);assert.equal(grouped.viewGroup.id,'focus');
  const groupNative=await fetch(`${tvBase}/api/state`).then(r=>r.json());assert.ok(groupNative.payload.urls.length>0);assert.ok(groupNative.payload.urls.every(i=>i.id==='usinagem-diaria'||i.id.startsWith('usinagem-carteira')));assert.equal(groupNative.payload.urls.find(i=>i.id==='usinagem-diaria').duration,25);
  await page.reload({waitUntil:'domcontentloaded'});await page.evaluate(()=>{openStationSettings();showSettingsSection('usinagem');});await page.locator('[data-usi-tab="groups"]').click();await page.locator('[data-groups-enabled]').waitFor();assert.equal(await page.locator('[data-groups-enabled]').isChecked(),true);
  await page.screenshot({path:path.join(output,'portal-grupos.png')});
  await page.locator('[data-groups-enabled]').uncheck();await page.locator('[data-save]').click();await page.getByText('Programação salva.',{exact:false}).waitFor();
  await page.screenshot({path:path.join(output,'portal-usinagem-controles.png')});
  await page.locator('[data-usi-tab="screens"]').click();await page.locator('[data-content-category="alerts"]').click();await page.locator('[data-open-alerts]').click();assert.equal(await page.locator('[data-settings-section="alerts"]').evaluate(e=>e.classList.contains('settings-section-visible')),true);
  await page.evaluate(()=>showSettingsSection('usinagem'));await page.locator('[data-content-category="ppr"]').click();await page.locator('[data-open-ppr]').click();assert.equal(await page.locator('[data-settings-section="ppr"]').evaluate(e=>e.classList.contains('settings-section-visible')),true);assert.deepEqual(errors,[]);
  const player=await browser.newPage({viewport:{width:1920,height:1080}});await player.goto(tvBase,{waitUntil:'networkidle'});await player.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  assert.equal(await player.locator('button,a,input,select').count(),0);
  const clock1=await player.locator('[data-countdown]').textContent();await player.waitForTimeout(1300);const clock2=await player.locator('[data-countdown]').textContent();assert.notEqual(clock1,clock2);
  await player.screenshot({path:path.join(output,'player-claro-contador.png')});await player.locator('.slide-in').waitFor({state:'attached',timeout:28000});
  assert.equal(await player.locator('.slide-in').evaluate(e=>getComputedStyle(e).animationName),'enter-from-right');await player.locator('.slide-in').waitFor({state:'detached',timeout:2000});assert.equal(await player.locator('.tv-screen').count(),1);
  for(const viewport of [{width:1920,height:1080},{width:1280,height:720}]){await player.setViewportSize(viewport);await player.waitForTimeout(100);assert.equal(await player.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight),false);}
  const report={at:new Date().toISOString(),productionDataReadOnly:true,temporaryServices:true,browserBridgeForTestPorts:true,screens:saved.screens.length,playlist:saved.playlist.length,saveReloadPersistence:true,nativeStateTiming:true,pprImageHttp:200,controls:0,scrollbars:0,countdown:[clock1,clock2],automaticTransition:'enter-from-right',errors};
  await fs.writeFile(path.join(output,'portal-verificacao.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{
  await browser?.close();await dedicated?.close();await central?.close();
  const target=path.resolve(temp);if(path.dirname(target)===path.resolve(os.tmpdir())&&path.basename(target).startsWith('usinagem-portal-qa-'))await fs.rm(target,{recursive:true,force:true});
}
