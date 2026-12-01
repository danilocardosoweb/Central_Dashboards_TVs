import {defaultGroups,validateGroups} from './groups.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
export const TRANSITIONS=['slide-left','slide-right','slide-up','slide-down','fade','none','zoom','zoom-out'];
export const screenId=/^(diaria|semanal|mensal|maquinas|turnos|qualidade|paradas|oee|carteira)(?:-\d{1,3})?$/;
const fail=text=>{throw Object.assign(new Error(text),{status:400});};
const bounded=(n,min,max,label)=>{if(!Number.isInteger(n)||n<min||n>max)fail(`${label}: use um número inteiro de ${min} a ${max}.`);return n;};
export function defaults(config={}){return {slideSeconds:config.slideSeconds||25,transitionEffect:'slide-left',transitionDuration:600,durations:{},enabled:{oee:false},includePpr:true,includeAlerts:true,selectedAlertIds:null,pprSeconds:20,pprEnabled:{},pprDurations:{},priorityMode:'auto',prioritySort:'due-order',priorityOrder:[],priorityDone:[],viewGroups:defaultGroups(),readingMode:'readable'};}
export function validateSettings(input,config={}){
  if(!input||typeof input!=='object'||Array.isArray(input))fail('Configuração inválida.');
  const s={...defaults(config),...input};
  if(!TRANSITIONS.includes(s.transitionEffect))fail('Transição inválida.');
  bounded(s.slideSeconds,5,300,'Tempo padrão');bounded(s.pprSeconds,5,300,'Tempo do PPR');bounded(s.transitionDuration,300,2000,'Duração da transição');
  for(const name of ['includePpr','includeAlerts'])if(typeof s[name]!=='boolean')fail('Opção de conteúdo inválida.');
  for(const name of ['durations','enabled','pprEnabled','pprDurations']){
    if(!s[name]||typeof s[name]!=='object'||Array.isArray(s[name])||Object.keys(s[name]).length>150)fail('Lista de telas inválida.');
    for(const [id,value] of Object.entries(s[name])){if(!(name.startsWith('ppr')?/^[A-Za-z0-9][A-Za-z0-9_-]{0,149}$/.test(id):screenId.test(id)))fail('Tela desconhecida.');if(name==='durations'||name==='pprDurations')bounded(value,5,300,'Tempo da tela');else if(typeof value!=='boolean')fail('Participação da tela inválida.');}
  }
  if(s.selectedAlertIds!==null&&(!Array.isArray(s.selectedAlertIds)||s.selectedAlertIds.length>200||s.selectedAlertIds.some(id=>typeof id!=='string'||id.length>150)))fail('Seleção de avisos inválida.');
  if(!['auto','manual'].includes(s.priorityMode)||!Array.isArray(s.priorityOrder)||s.priorityOrder.length>100||s.priorityOrder.some(id=>typeof id!=='string'||!id.trim()||id.length>300)||new Set(s.priorityOrder).size!==s.priorityOrder.length)fail('Lista de prioridades inválida.');
  if(!Array.isArray(s.priorityDone)||s.priorityDone.length>200||s.priorityDone.some(id=>typeof id!=='string'||!id.trim()||id.length>300)||new Set(s.priorityDone).size!==s.priorityDone.length)fail('Lista de itens atendidos inválida.');
  if(!['due-order','manual'].includes(s.prioritySort))fail('Ordenação de prioridades inválida.');
  if(!['readable','standard'].includes(s.readingMode))fail('Modo de leitura inválido.');
  return {slideSeconds:s.slideSeconds,transitionEffect:s.transitionEffect,transitionDuration:s.transitionDuration,durations:{...s.durations},enabled:{oee:false,...s.enabled},includePpr:s.includePpr,includeAlerts:s.includeAlerts,selectedAlertIds:s.selectedAlertIds===null?null:[...new Set(s.selectedAlertIds)],pprSeconds:s.pprSeconds,pprEnabled:{...s.pprEnabled},pprDurations:{...s.pprDurations},priorityMode:s.priorityMode,prioritySort:s.prioritySort,priorityOrder:[...s.priorityOrder],priorityDone:[...s.priorityDone],viewGroups:validateGroups(s.viewGroups),readingMode:s.readingMode};
}
export class ControlStore{
  constructor(dir,config){this.file=path.join(dir,'programacao.json');this.config=config;this.queue=Promise.resolve();}
  async read(){try{const row=JSON.parse(await fs.readFile(this.file,'utf8'));return {...row,settings:validateSettings(row.settings,this.config)};}catch(e){if(e.code!=='ENOENT')throw e;return {revision:0,updatedAt:null,settings:defaults(this.config)};}}
  save(input){const job=this.queue.then(async()=>{const current=await this.read();if(input.revision!==current.revision)throw Object.assign(new Error('A programação mudou em outra janela. Atualize antes de salvar.'),{status:409});const settings=validateSettings(input.settings,this.config),next={revision:current.revision+1,updatedAt:new Date().toISOString(),settings,groupStartedAt:JSON.stringify(current.settings.viewGroups)!==JSON.stringify(settings.viewGroups)?new Date().toISOString():current.groupStartedAt||new Date().toISOString()};await fs.mkdir(path.dirname(this.file),{recursive:true});await fs.writeFile(`${this.file}.tmp`,JSON.stringify(next,null,2));await fs.rename(`${this.file}.tmp`,this.file);return next;});this.queue=job.catch(()=>{});return job;}
}
export function targeted(item){const matches=(list,id)=>!Array.isArray(list)||!list.length||list.includes('*')||list.includes(id);return matches(item?.areaIds,'usinagem')&&matches(item?.stationIds,'station-usinagem');}
export function activeAlert(item,now=new Date()){return item?.enabled!==false&&targeted(item)&&(!item.start||Date.parse(item.start)<=+now)&&(!item.end||Date.parse(item.end)>=+now);}
export function selectedPpr(ppr){
  if(!ppr?.enabled||!targeted(ppr)||ppr.renderStatus!=='ready')return [];
  const slides=ppr.renderedSlides||[],ids=new Set((ppr.indicators||[]).filter(i=>i.enabled!==false).map(i=>i.id));
  return slides.filter(s=>s.kind==='summary'?ppr.showSummary!==false:s.kind==='general'?ppr.showIndicators!==false&&ppr.displayMode==='general':s.kind==='individual'&&ppr.showIndicators!==false&&ppr.displayMode!=='general'&&(s.indicatorIds||[]).some(id=>ids.has(id)));
}
export function playlist(publication,config,settings,central={},media=x=>x,now=new Date()){
  const items=(publication?.files||[]).filter(f=>(settings.enabled[f.id]??settings.enabled[f.id.replace(/-\d+$/,'')])!==false).map(f=>({id:`usinagem-${f.id}`,screenId:f.id,kind:'indicator',title:f.title,duration:settings.durations[f.id]||settings.durations[f.id.replace(/-\d+$/,'')]||settings.slideSeconds,imageUrl:`${config.primaryUrl}/imagens/${publication.generation}/${f.id}.png`}));
  if(settings.includePpr)for(const s of selectedPpr(central.ppr)){if(settings.pprEnabled?.[s.id]===false)continue;const imageUrl=media(s.imageUrl);if(imageUrl)items.push({id:`portal-${s.id}`,kind:'image',title:s.title,duration:settings.pprDurations?.[s.id]||settings.pprSeconds,imageUrl,source:'ppr'});}
  const alerts=settings.includeAlerts?(central.alerts||[]).filter(a=>activeAlert(a,now)&&(settings.selectedAlertIds===null||settings.selectedAlertIds.includes(a.id))).toSorted((a,b)=>(a.displayOrder||0)-(b.displayOrder||0)):[];
  const nativeAlerts=[];
  for(const a of alerts){
    const raw=a.rokuImageUrl||a.mediaUrl||a.imageUrl||a.attachmentUrl||'',imageUrl=raw?media(raw):'';
    if(raw&&!imageUrl)continue;
    const source={...a,imageUrl,mediaUrl:imageUrl,attachmentUrl:imageUrl,rokuImageUrl:imageUrl,stationIds:['station-usinagem'],areaIds:['usinagem']};nativeAlerts.push(source);
    if(a.displayMode==='banner')continue;
    items.push({id:`portal-${a.id}`,kind:a.mediaType==='video'?'video':imageUrl?'image':'message',title:a.title,body:a.body,duration:Number(a.duration)||20,imageUrl,source:'alert'});
  }
  return {items,alerts:nativeAlerts,banners:nativeAlerts.filter(a=>a.displayMode==='banner')};
}
export function stateRevision(...parts){return parseInt(createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0,7),16);}
