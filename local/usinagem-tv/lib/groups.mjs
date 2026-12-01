export function defaultGroups(){return {enabled:false,groups:[
 {id:'focus',name:'Foco da produção',minutes:10,mode:'selected',members:['screen:diaria','family:carteira']},
 {id:'others',name:'Demais indicadores',minutes:5,mode:'remaining',members:[]}
]};}
export function validateGroups(value){
 const fail=()=>{throw Object.assign(new Error('Grupos inválidos: use até 8 grupos, 1 a 240 minutos e selecione as telas.'),{status:400});};
 if(!value||typeof value.enabled!=='boolean'||!Array.isArray(value.groups)||value.groups.length>8||value.enabled&&!value.groups.length)fail();
 const ids=new Set();
 const groups=value.groups.map(g=>{
  if(!g||typeof g.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(g.id)||ids.has(g.id)||typeof g.name!=='string'||!g.name.trim()||g.name.length>80||!Number.isInteger(g.minutes)||g.minutes<1||g.minutes>240||!['selected','remaining','all'].includes(g.mode)||!Array.isArray(g.members)||g.members.length>200||g.members.some(m=>typeof m!=='string'||!/^(screen|family|ppr|alert):[A-Za-z0-9_-]{1,150}$/.test(m))||g.mode==='selected'&&!g.members.length)fail();
  ids.add(g.id);return {id:g.id,name:g.name.trim(),minutes:g.minutes,mode:g.mode,members:[...new Set(g.members)]};
 });
 return {enabled:value.enabled,groups};
}
export function itemGroupKey(item){
 if(item.source==='ppr')return `ppr:${item.id.replace(/^portal-/,'')}`;
 if(item.source==='alert')return `alert:${item.id.replace(/^portal-/,'')}`;
 return `screen:${item.screenId||''}`;
}
export function groupedPlan(plan,config,startedAt,now=new Date()){
 if(!config?.enabled)return {...plan,group:null};
 const explicit=new Set(config.groups.filter(g=>g.mode==='selected').flatMap(g=>g.members));
 const matches=(g,key)=>{const keys=[key];if(key.startsWith('screen:'))keys.push(key.replace('screen:','family:').replace(/-\d+$/,''));return g.mode==='all'?true:g.mode==='remaining'?!keys.some(k=>explicit.has(k)):keys.some(k=>g.members.includes(k));};
 const usable=config.groups.map(g=>({...g,items:plan.items.filter(i=>matches(g,itemGroupKey(i))),banners:plan.banners.filter(a=>matches(g,`alert:${a.id}`))})).filter(g=>g.items.length);
 if(!usable.length)return {...plan,group:{fallback:true,name:'Programação geral',token:'fallback',reason:'Grupos sem telas disponíveis; exibindo a seleção geral.'}};
 const anchor=Date.parse(startedAt),start=Number.isFinite(anchor)?anchor:+now,total=usable.reduce((sum,g)=>sum+g.minutes*60000,0);
 const elapsed=Math.max(0,+now-start),cycle=Math.floor(elapsed/total);let position=elapsed%total,offset=0,current=usable[0];
 for(const g of usable){if(position<g.minutes*60000){current=g;break;}position-=g.minutes*60000;offset+=g.minutes*60000;}
 const begins=start+cycle*total+offset,ends=begins+current.minutes*60000;
 const alertIds=new Set([...current.items.filter(i=>i.source==='alert').map(i=>i.id.replace(/^portal-/,'')),...current.banners.map(a=>a.id)]);
 return {items:current.items,banners:current.banners,alerts:plan.alerts.filter(a=>alertIds.has(a.id)),group:{id:current.id,name:current.name,minutes:current.minutes,token:`${startedAt}/${cycle}/${current.id}`,beginsAt:new Date(begins).toISOString(),endsAt:new Date(ends).toISOString(),remainingSeconds:Math.max(0,Math.ceil((ends-+now)/1000)),cycleMinutes:total/60000,skipped:config.groups.length-usable.length}};
}

export function groupCatalog(plan){const names={diaria:'Produção diária',semanal:'Produção semanal',mensal:'Produção mensal',carteira:'Prioridades',maquinas:'Máquinas',turnos:'Turnos',qualidade:'Qualidade',oee:'OEE',paradas:'Paradas'};const map=new Map();for(const i of plan.items){if(!i.source){const base=(i.screenId||'').replace(/-\d+$/,'');map.set('family:'+base,{key:'family:'+base,title:(names[base]||base)+' · todas as páginas',source:'family'});}const k=itemGroupKey(i);map.set(k,{key:k,title:(i.source==='ppr'?'PPR · ':'')+i.title,source:i.source||'indicator'});}for(const a of plan.banners)map.set('alert:'+a.id,{key:'alert:'+a.id,title:'Faixa · '+a.title,source:'alert'});return [...map.values()];}
