import {groupedPlan,groupCatalog} from './lib/groups.mjs';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {applyPriorities} from './lib/priorities.mjs';
import {buildDashboard} from './lib/model.mjs';
import {loadSource} from './lib/source.mjs';
import {screensFor} from './lib/view.mjs';
import {ControlStore,defaults,playlist,stateRevision,selectedPpr} from './lib/control.mjs';
import {CentralContent} from './lib/central-content.mjs';
import {Readable} from 'node:stream';

export const ROOT=path.dirname(fileURLToPath(import.meta.url));
const MIME={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.zip':'application/zip'};
export async function configuration() {
  const base=JSON.parse(await fs.readFile(path.join(ROOT,'config.json'),'utf8'));
  let local={};try{local=JSON.parse(await fs.readFile(path.join(ROOT,'config.local.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
  const c={...base,...local};
  c.port=Number(c.port);c.refreshSeconds=Number(c.refreshSeconds);c.slideSeconds=Number(c.slideSeconds);
  if(!Number.isInteger(c.port)||c.port<1024||c.port>65535)throw new Error('Porta inválida.');
  if(!Number.isFinite(c.refreshSeconds)||c.refreshSeconds<60||c.refreshSeconds>3600)throw new Error('Atualização deve ficar entre 60 e 3600 segundos.');
  if(!Number.isFinite(c.slideSeconds)||c.slideSeconds<10||c.slideSeconds>120)throw new Error('Duração da tela inválida.');
  const source=new URL(c.supabaseUrl);
  if(source.protocol!=='https:'||!source.hostname.endsWith('.supabase.co')||source.pathname!=='/'||source.username||source.password)throw new Error('Endereço Supabase inválido.');
  if(!c.publishableKey?.startsWith('sb_publishable_'))throw new Error('Use apenas chave pública nesta configuração.');
  for(const key of ['primaryUrl','reserveUrl']){const u=new URL(c[key]);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw new Error(`Endereço inválido: ${key}`);c[key]=u.origin;}
  if(!['good','gross'].includes(c.quantityMeaning))throw new Error('quantityMeaning deve ser good ou gross.');
  return c;
}
const send=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));};
async function body(req){const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>16384)throw new Error('Mensagem grande demais.');chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks).toString()||'{}');}
const localRequest=req=>['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
export function rokuState(publication,config,{error=null,now=new Date(),control={revision:0,settings:defaults(config)},central={},media=x=>x}={}) {
  const files=publication?.files||[];
  const stale=publication && (+now-Date.parse(publication.createdAt)>config.refreshSeconds*3000);
  const warn=error||stale;
  const plan=groupedPlan(playlist(publication,config,control.settings,central,media,now),control.settings.viewGroups,control.groupStartedAt,now);
  return {id:'usinagem-tv',revision:stateRevision(publication?.revision,control.revision,plan.items,plan.alerts,plan.group?.token,error,Boolean(stale)),updated_at:publication?.createdAt||now.toISOString(),
    payload:{version:1,areas:[{id:'usinagem',name:'Usinagem'}],stations:[{id:'station-usinagem',name:'TV Usinagem',areaId:'usinagem',localIp:config.tvIp}],
      urls:plan.items.filter(i=>i.source!=='alert').map(i=>({id:i.id,name:`Usinagem · ${i.title}`,enabled:true,areaIds:['usinagem'],stationIds:['station-usinagem'],duration:i.duration,rokuImageUrl:i.imageUrl})),
      settings:{defaultDuration:control.settings.slideSeconds,transitionTime:control.settings.slideSeconds*1000,countdownEnabled:true,transitionEffect:control.settings.transitionEffect,transitionDuration:control.settings.transitionDuration,viewGroupToken:plan.group?.token||'',viewGroupName:plan.group?.name||''},ppr:{enabled:false,indicators:[]},alerts:[...plan.alerts,...(warn?[{id:'usinagem-source-warning',enabled:true,title:'Usinagem: atualização pendente',body:`Exibindo a última consulta válida, de ${publication?.createdAt||'data desconhecida'}. A conexão será tentada novamente.`,displayMode:'fullscreen',contentType:'message',duration:10,stationIds:['station-usinagem'],areaIds:['usinagem']}]:[])]}};
}
async function openBrowser(){let last;for(const opts of [{channel:'chrome'},{channel:'msedge'},{}]){try{return await chromium.launch({headless:true,...opts});}catch(e){last=e;}}throw new Error(`Não foi possível abrir o navegador de renderização: ${last?.message?.split('\n')[0]}`);}
export async function createService(config=null,{source=loadSource,dataDir=path.join(ROOT,'dados'),centralProvider=null}={}) {
  config ||= await configuration();
  const DATA=path.resolve(dataDir),MEDIA=path.join(DATA,'imagens');
  let publication=null,error=null,lastAttempt=null,busy=false,currentJob=null,timer=null,closed=false,heartbeat=null,priorityDirty=false;
  await fs.mkdir(MEDIA,{recursive:true});
  const controls=new ControlStore(DATA,config);
  const central=centralProvider===false?{payload:{},error:null,revision:0,media:x=>x,start:async()=>{},close:async()=>{}}:centralProvider||new CentralContent(DATA,config.primaryUrl);
  const planFor=async()=>{const control=await controls.read();const plan=playlist(publication,config,control.settings,central.payload,u=>central.media(u));return {control,plan,active:groupedPlan(plan,control.settings.viewGroups,control.groupStartedAt)};};
  try{publication=JSON.parse(await fs.readFile(path.join(DATA,'publicado.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')console.error('Publicação anterior indisponível:',e.message);}
  async function saveAtomic(file,data){const temp=`${file}.tmp`;await fs.writeFile(temp,JSON.stringify(data,null,2),'utf8');await fs.rename(temp,file);}
  async function renderAndPublish(model){
    const generation=`g${Date.now()}`, dir=path.join(MEDIA,generation);await fs.mkdir(dir);
    let browser;
    try{
      browser=await openBrowser();
      const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
      await page.goto(`http://127.0.0.1:${config.port}/?capture=1`,{waitUntil:'networkidle',timeout:20000});
      await page.waitForFunction(()=>typeof window.renderUsinagem==='function');
      const files=[];
      for(const screen of screensFor(model)){
        await page.evaluate(({model,id})=>window.renderUsinagem(model,id),{model,id:screen.id});
        await page.evaluate(()=>document.fonts.ready);
        const overflow=await page.evaluate(()=>[...document.querySelectorAll('main,.hero,.metric,.panel,.priority-board,.priority-table,.quality-card')].filter(el=>el.scrollHeight>el.clientHeight+3||el.scrollWidth>el.clientWidth+3).map(el=>el.className));
        if(overflow.length)throw new Error(`Conteúdo excede a tela ${screen.id}: ${overflow.join(', ')}.`);
        const file=path.join(dir,`${screen.id}.png`);await page.screenshot({path:file,type:'png',animations:'disabled'});
        const stat=await fs.stat(file);if(stat.size<10000||stat.size>4*1024*1024)throw new Error('Imagem fora do tamanho esperado para TV.');
        files.push({...screen,bytes:stat.size});
      }
      const next={generation,createdAt:model.asOf,revision:(publication?.revision||0)+1,dashboard:model,files};
      await saveAtomic(path.join(DATA,'publicado.json'),next);
      publication=next;
      // Keep three completed generations; never delete unrelated files or an active generation.
      const generations=(await fs.readdir(MEDIA,{withFileTypes:true})).filter(d=>d.isDirectory()&&/^g\d{13}$/.test(d.name)).map(d=>d.name).sort().reverse();
      for(const name of generations.slice(3)){const target=path.resolve(MEDIA,name);if(path.dirname(target)===path.resolve(MEDIA)&&name!==publication.generation)await fs.rm(target,{recursive:true,force:true});}
    }catch(e){const target=path.resolve(dir);if(path.dirname(target)===path.resolve(MEDIA)&&generation!==publication?.generation)await fs.rm(target,{recursive:true,force:true});throw e;}
    finally{if(browser)await browser.close();}
  }
  async function update(reuse=false){
    if(busy||closed)return;
    busy=true;priorityDirty=false;lastAttempt=new Date().toISOString();
    try{const base=reuse&&publication?.dashboard.backlog.candidates?publication.dashboard:buildDashboard(await source(config),{quantityMeaning:config.quantityMeaning,dailyTargets:config.dailyTargets});const control=await controls.read();const model={...applyPriorities(base,control.settings),readingMode:control.settings.readingMode};await renderAndPublish(model);if(!reuse)error=null;console.log(`[usinagem] ${publication.createdAt} · ${publication.files.length} telas publicadas · ${model.monthly.records} apontamentos no mês`);}
    catch(e){error=String(e.message).slice(0,500);console.error('[usinagem] Últimas imagens preservadas:',error);}
    finally{busy=false;if(priorityDirty&&!closed)schedule(true);}
  }
  function schedule(reuse=false){if(busy)return false;currentJob=update(reuse);return true;}
  const server=http.createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://local');const route=url.pathname;
      if(req.method==='GET'&&route==='/api/state'){const {control}=await planFor();return send(res,200,rokuState(publication,config,{error,control,central:central.payload,media:u=>central.media(u)}));}
      if(req.method==='GET'&&route==='/api/dashboard'){const {control,active:plan}=await planFor();return publication?send(res,200,{dashboard:publication.dashboard,slideSeconds:control.settings.slideSeconds,settings:control.settings,controlRevision:control.revision,playlist:plan.items,banners:plan.banners,viewGroup:plan.group,error,busy}):send(res,503,{error:error||'Primeira atualização em andamento.'});}
      if(route==='/api/control'){
        if(req.method==='GET'){const {control,plan,active}=await planFor();return send(res,200,{...control,viewGroup:active.group,groupCatalog:groupCatalog(plan),ready:Boolean(publication),busy,error,source:publication?.createdAt,central:{error:central.error,lastSync:central.lastSync,pprReady:central.payload.ppr?.renderStatus==='ready'},oee:publication?.dashboard.oee,priorityCandidates:publication?.dashboard.backlog.candidates||[],priorityPublishedMode:publication?.dashboard.backlog.priorityMode,priorityPublishedIds:publication?.dashboard.backlog.next.map(o=>o.id)||[],pprScreens:selectedPpr(central.payload.ppr).map(s=>({id:s.id,title:s.title||'PPR',imageUrl:central.media(s.imageUrl)})),screens:(publication?.files||[]).map(f=>({...f,imageUrl:`${config.primaryUrl}/imagens/${publication.generation}/${f.id}.png`})),alerts:(central.payload.alerts||[]).map(a=>({id:a.id,title:a.title,enabled:a.enabled,start:a.start,end:a.end,areaIds:a.areaIds,stationIds:a.stationIds,displayMode:a.displayMode})),playlist:plan.items.map(i=>({id:i.id,title:i.title,duration:i.duration,source:i.source||'indicator'}))});}
        if(req.method==='PUT'){if(!localRequest(req)||req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`)return send(res,403,{error:'Salve pela Central local.'});const before=await controls.read(),saved=await controls.save(await body(req));if(JSON.stringify([before.settings.priorityMode,before.settings.prioritySort,before.settings.priorityOrder,before.settings.priorityDone,before.settings.readingMode])!==JSON.stringify([saved.settings.priorityMode,saved.settings.prioritySort,saved.settings.priorityOrder,saved.settings.priorityDone,saved.settings.readingMode])){priorityDirty=true;schedule(true);}return send(res,200,saved);}
      }
      if(req.method==='GET'&&route==='/api/health')return send(res,200,{service:'usinagem-tv',version:'1.0.0',tvIp:config.tvIp,ready:Boolean(publication),busy,error,lastAttempt,lastSuccess:publication?.createdAt,images:publication?.files.length||0,tv:heartbeat?{...heartbeat,online:Date.now()-Date.parse(heartbeat.receivedAt)<150000}:null});
      if(req.method==='POST'&&route==='/api/refresh'){
        if(!localRequest(req)||req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`)return send(res,403,{error:'Atualização manual disponível apenas neste computador.'});
        return send(res,202,{ok:true,started:schedule()});
      }
      if(req.method==='POST'&&route==='/api/tv-status'){
        const input=await body(req);const id=input.stationId||input.stationid;
        if(id!=='station-usinagem')return send(res,400,{error:'Estação diferente da Usinagem.'});
        const text=(key,max=160)=>String(input[key]??input[key.toLowerCase()]??'').replace(/[\u0000-\u001f]/g,' ').slice(0,max);
        heartbeat={receivedAt:new Date().toISOString(),stationId:id,appVersion:text('appVersion',40),currentTitle:text('currentTitle'),lastError:text('lastError',300),uptimeSeconds:Math.max(0,Number(input.uptimeSeconds??input.uptimeseconds)||0)};
        await saveAtomic(path.join(DATA,'tv.json'),heartbeat);return send(res,200,{ok:true});
      }
      if(!['GET','HEAD'].includes(req.method))return send(res,405,{error:'Método não permitido.'});
      if(/^\/imagens\/central\/[a-f0-9]{32}\.[a-z0-9]+$/.test(route)){
        const upstreamPath=central.paths?.get(path.basename(route));if(!upstreamPath)return send(res,404,{error:'Mídia não encontrada na programação.'});
        const headers={};if(req.headers.range&&/^bytes=\d*-\d*$/.test(req.headers.range))headers.Range=req.headers.range;
        const upstream=await fetch(`http://127.0.0.1:8787${upstreamPath}`,{method:req.method,headers,signal:AbortSignal.timeout(30000)});
        if(!upstream.ok)return send(res,502,{error:'A Central não disponibilizou esta mídia.'});
        const out={'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'};for(const h of ['content-type','content-length','accept-ranges','content-range'])if(upstream.headers.has(h))out[h]=upstream.headers.get(h);
        res.writeHead(upstream.status,out);if(req.method==='HEAD')return res.end();return Readable.fromWeb(upstream.body).pipe(res);
      }
      let file;
      if(route==='/')file=path.join(ROOT,'web','index.html');
      else if(['/tv.css','/adjustments.css','/theme-light.css','/preview.mjs','/theme-large.css'].includes(route))file=path.join(ROOT,'web',route.slice(1));
      else if(['/view.mjs'].includes(route))file=path.join(ROOT,'lib',route.slice(1));
      else if(/^\/imagens\/g\d{13}\/(diaria|semanal|mensal|maquinas|turnos|qualidade|paradas|oee|carteira)(?:-\d{1,3})?\.png$/.test(route))file=path.join(DATA,route.slice(1));
      else if(['/downloads/Usinagem_TV_Roku_V_67.zip','/downloads/Usinagem_TV_Roku_V_68.zip','/downloads/Usinagem_TV_Roku_V_69.zip','/downloads/Usinagem_TV_Roku_V_70.zip'].includes(route))file=path.join(ROOT,'dist',path.basename(route));
      else return send(res,404,{error:'Arquivo não encontrado.'});
      const buffer=await fs.readFile(file);res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Content-Length':buffer.length,'Cache-Control':route.startsWith('/imagens/')?'public, max-age=3600':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:buffer);
    }catch(e){if(!res.headersSent)send(res,e.status||(e.code==='ENOENT'?404:500),{error:e.code==='ENOENT'?'Arquivo não encontrado.':e.status?e.message:'Falha ao atender a solicitação.'});else res.destroy();}
  });
  return {server,async listen(){await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(config.port,'0.0.0.0',resolve);});config.port=server.address().port;await central.start();schedule();timer=setInterval(()=>schedule(),config.refreshSeconds*1000);return config.port;},update,
    async close(){closed=true;clearInterval(timer);await central.close();if(currentJob)await currentJob;await new Promise(resolve=>server.close(resolve));},
    get status(){return {publication,error,busy};}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const service=await createService();await service.listen();console.log('Usinagem: http://localhost:8788/ · TV 192.168.0.148');
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await service.close();process.exit(0);});
}
