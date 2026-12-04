export const SCREENS=[
  {id:'diaria',title:'Produção diária'}, {id:'semanal',title:'Produção da semana'},
  {id:'mensal',title:'Produção do mês'}, {id:'maquinas',title:'Produção por máquina'},
  {id:'turnos',title:'Turnos e produtividade'}, {id:'qualidade',title:'Qualidade e refugo'},
  {id:'oee',title:'Eficiência da Usinagem · OEE'}, {id:'paradas',title:'Paradas da Usinagem'}, {id:'carteira',title:'Programação e prioridades'}
];
export function screensFor(m){if(m.readingMode==='readable')return readableScreens(m);return SCREENS.flatMap(s=>{
  const count=s.id==='maquinas'?Math.max(1,Math.ceil(m.monthly.machines.length/5)):s.id==='carteira'?Math.max(1,Math.ceil(m.backlog.next.length/5)):1;
  return Array.from({length:count},(_,page)=>({...s,id:page?`${s.id}-${page+1}`:s.id,page}));
});}
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt=(x,dec=0)=>x==null?'—':Number(x).toLocaleString('pt-BR',{maximumFractionDigits:dec});
const date=d=>d?new Date(d.length===10?`${d}T12:00:00-03:00`:d).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit'}):'—';
const stamp=d=>d?new Date(d).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'Sem registros';
const unit=u=>u==='PC'?'peças':u==='KG'?'kg':'unidade pendente';
const hours=x=>`${fmt(x,1)} h`,empty=t=>`<div class="empty">${esc(t)}</div>`;
const measure=(p,u)=>p.measures?.[u]||{quantity:p.units?.find(t=>t.unit===u)?.good??null,productivity:p.units?.find(t=>t.unit===u)?.productivity??null,records:0,totalRecords:p.records,missing:p.records,partial:true,estimated:0,validTimeRecords:0};
function metric(label,value,detail='',tone='blue'){return `<article class="metric ${tone}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(detail)}</small></article>`;}
function panel(title,sub,body,classes=''){return `<section class="panel ${classes}"><div class="panel-head"><h2>${esc(title)}</h2><span>${esc(sub)}</span></div>${body}</section>`;}
function coverage(t,rate=false){if(!t.totalRecords)return 'Sem apontamentos no período';if(t.quantity==null)return 'Sem unidade ou peso suficiente';const count=rate?t.validTimeRecords:t.records;return `${count}/${t.totalRecords} apontamentos${count<t.totalRecords?' · parcial':''}`;}
function value(t,rate=false){const n=rate?t.productivity:t.quantity;return `${fmt(n,rate||t.estimated?1:0)}${n!=null&&((rate?t.validTimeRecords:t.records)<t.totalRecords)?'*':''}`;}
function bars(items,{field='hours',suffix=' h',max=5}={}){if(!items.length)return empty('Sem registros neste período.');const maxValue=Math.max(1,...items.map(i=>i[field]));return `<div class="bars">${items.slice(0,max).map(i=>`<div class="bar-row"><div><span>${esc(i.name)}</span><b>${fmt(i[field],1)}${suffix}</b></div><div class="track"><i style="width:${Math.max(0,i[field]/maxValue*100)}%"></i></div></div>`).join('')}</div>`;}
export function trendAverage(items,u){
  const values=items.map(p=>{const t=measure(p,u);return {value:p.records?t.quantity:0,partial:!!(p.records&&t.partial)};});
  const known=values.filter(p=>Number.isFinite(p.value)),average=known.length?known.reduce((sum,p)=>sum+p.value,0)/known.length:null;
  return {average,count:known.length,total:items.length,partial:known.length<items.length||values.some(p=>p.partial)};
}
function trend(items,u,monthly){
  const values=items.map(p=>{const t=measure(p,u);return {v:p.records?t.quantity:0,partial:t.partial&&p.records>0,label:monthly?new Date(`${p.month}T12:00:00-03:00`).toLocaleDateString('pt-BR',{month:'short'}).replace('.',''):date(p.day)};});
  const maximum=Math.max(1,...values.map(i=>i.v||0)),stats=trendAverage(items,u),level=stats.average===null?null:Math.max(0,Math.min(100,stats.average/maximum*100));
  return `<div class="columns">${values.map((i,k)=>`<div class="column ${k===values.length-1?'current':''}"><b>${fmt(i.v,u==='PC'?0:1)}${i.v!=null&&i.partial?'*':''}</b><div class="column-track"><i style="height:${i.v?Math.max(2,i.v/maximum*100):0}%"></i>${level===null?'':`<span class="trend-average-segment" style="bottom:${level}%" aria-hidden="true"></span>`}</div><span>${esc(i.label)}</span></div>`).join('')}</div>`;
}
function trendPanel(items,u,monthly){
  const stats=trendAverage(items,u),period=monthly?'meses':'dias',average=stats.average===null?'Média indisponível':`Média: ${fmt(stats.average,1)} ${unit(u)}${stats.partial?'*':''}`;
  const note=stats.count<stats.total?`${stats.count}/${stats.total} ${period} com valor conhecido`:`${stats.total} ${period} · inclui ${monthly?'mês atual':'hoje'} e zeros`;
  return `<section class="panel trend-panel"><div class="panel-head"><h2>${monthly?'Últimos 6 meses':'Últimos 7 dias'} · ${unit(u)}</h2><div class="trend-caption"><strong class="trend-average-label">${esc(average)}</strong><small>${esc(note)}${u==='KG'?' · peso apontado/estimado':''}${stats.partial?' · parcial':''}</small></div></div>${trend(items,u,monthly)}</section>`;
}

function contribution(p,u){return `<div class="period-shares">${(p.shifts||[]).map(s=>{const t=s.measures[u],n=s.records?t.quantity:0;return `<div class="period-share ${s.id||'unknown'}"><span>${esc(s.name)}</span><b>${fmt(n,u==='KG'?1:0)}${t.partial?'*':''} <small>${unit(u)}</small></b><strong>${s.shares[u]==null?'—':fmt(s.shares[u],1)+'%'}${p.measures[u].partial?'*':''}</strong></div>`;}).join('')}</div>`;}
function production(m,id,section=null){
  const p=id==='diaria'?m.daily:id==='semanal'?m.weekly:m.monthly,pc=measure(p,'PC'),kg=measure(p,'KG');
  const range=id==='diaria'?'Hoje, até a última consulta':`${date(p.from)} a ${date(m.dates.today)} · período em andamento`;
  const hero=(u,t)=>`<section class="hero quantity-hero"><div class="hero-overline">${u==='PC'?'PRODUÇÃO EM PEÇAS':'PRODUÇÃO EM KG'}<span>${t.estimated?u==='PC'?'Peças equivalentes':'Peso estimado pelo cadastro':u==='KG'?'Peso apontado':'Contagem apontada'}</span></div><div class="hero-value">${value(t)}<span>${unit(u)}</span></div><div class="hero-meta">${coverage(t)}${u==='KG'&&t.estimated?' · peso linear × comprimento':''}</div>${contribution(p,u)}</section>`;
  if(section==='trends')return `<div class="readable-trend-grid">${['PC','KG'].map(u=>trendPanel(id==='mensal'?m.months:m.days,u,id==='mensal')).join('')}</div>`;
  if(section==='PC'||section==='KG')return `<div class="period-line">${esc(range)}</div><div class="readable-trend">${trendPanel(id==='mensal'?m.months:m.days,section,id==='mensal')}</div>`;
  return `<div class="period-line">${esc(range)}<span>${p.records} apontamentos · ${p.machines.length} máquinas</span></div><div class="production-top dual-production">${hero('PC',pc)}${hero('KG',kg)}</div><div class="metrics production-stats">${metric('Produtividade · peças/h',value(pc,true),coverage(pc,true))}${metric('Produtividade · kg/h',value(kg,true),`${coverage(kg,true)}${kg.estimated?' · peso estimado':''}`,'teal')}${metric('Paletes gerados',fmt(p.pallets?.generated??null),`${fmt(p.pallets?.finished??null)} finalizados no período`,'teal')}${metric('Tempo produtivo registrado',hours(p.productiveHours),`Paradas: ${hours(p.stopHours)}`,'amber')}</div>${section==='summary'?'':`<div class="trend-grid count-2">${['PC','KG'].map(u=>trendPanel(id==='mensal'?m.months:m.days,u,id==='mensal')).join('')}</div>`}`;
}
function machines(m,page){const p=m.monthly,size=m.readingMode==='readable'?3:5;return `<div class="metrics">${metric('Máquinas com apontamentos',fmt(p.machines.length),'Acumulado do mês','teal')}${metric('Horas produtivas',hours(p.productiveHours),'Intervalos simultâneos unidos')}${metric('Paletes gerados no mês',fmt(p.pallets?.generated??null),'Paletes de saída distintos','teal')}</div>${panel('Produção e produtividade',`Página ${page+1}/${Math.max(1,Math.ceil(p.machines.length/size))}`,p.machines.length?`<table class="machines-table physical-table"><thead><tr><th>Máquina</th><th>Peças</th><th>kg</th><th>Peças/h</th><th>kg/h</th></tr></thead><tbody>${p.machines.slice(page*size,page*size+size).map(r=>`<tr><td>${esc(r.name)}</td><td>${value(measure(r,'PC'))}</td><td>${value(measure(r,'KG'))}</td><td>${value(measure(r,'PC'),true)}</td><td>${value(measure(r,'KG'),true)}</td></tr>`).join('')}</tbody></table>`:empty('Sem produção por máquina neste mês.'))}<div class="screen-note">kg calculados pelo cadastro quando apontados em peças. * Resultado parcial por falta de dados.</div>`;}
function shiftScreen(m){const c=m.shiftComparison;if(!c)return empty('Atualizando os indicadores dos turnos…');
  const leader=(x,metric)=>x?`${x.names.join(' / ')} · ${fmt(x.value,1)} ${metric}`:'Comparativo incompleto';
  return `<div class="period-line">Últimos 7 dias operacionais encerrados · ${date(c.from)} a ${date(c.to)}<span>Horário de Brasília</span></div><div class="shift-grid">${c.shifts.map(s=>`<section class="shift-card"><div class="shift-heading"><h2>${s.name}</h2><span>${s.hours}</span></div><div class="shift-rates"><div><small>Peças/h</small><strong>${value(s.measures.PC,true)}</strong></div><div><small>kg/h</small><strong>${value(s.measures.KG,true)}</strong></div></div><div class="shift-totals"><span><b>${value(s.measures.PC)}</b> peças</span><span><b>${value(s.measures.KG)}</b> kg</span><span><b>${s.pallets}</b> paletes</span></div><div class="shift-detail">${s.records} apontamentos · ${hours(s.productiveHours)} produtivas · ${hours(s.stopHours)} de paradas</div></section>`).join('')}</div><div class="leaders"><span>Maior peças/h: <b>${esc(leader(c.leaders.piecesPerHour,'peças/h'))}</b></span><span>Maior kg/h: <b>${esc(leader(c.leaders.kgPerHour,'kg/h'))}</b></span></div>${panel('Destaques por operador','Ordenado por peças/h · tempos válidos',c.operators.length?`<table class="operator-table"><thead><tr><th>Operador / turno</th><th>Peças</th><th>kg</th><th>Peças/h</th><th>kg/h</th><th>Paletes</th></tr></thead><tbody>${c.operators.slice(0,3).map(r=>`<tr><td>${esc(r.name)} <small>${r.shifts.join(' / ')}</small></td><td>${value(r.measures.PC)}</td><td>${value(r.measures.KG)}</td><td>${value(r.measures.PC,true)}</td><td>${value(r.measures.KG,true)}</td><td>${r.pallets}</td></tr>`).join('')}</tbody></table>`:empty('Sem apontamentos por operador no recorte.'))}<div class="screen-note">Produtividade observada; produtos e máquinas podem diferir. kg estimados pelo cadastro · * cobertura parcial.</div>`;
}
function quality(m,page=null){const p={...m.monthly,units:page===null?m.monthly.units:m.monthly.units.slice(page,page+1)};return `<div class="quality-grid">${p.units.length?p.units.map(t=>`<section class="quality-card ${t.unit==='N/I'?'pending':''}"><span class="tag">${unit(t.unit)}</span><h2>Refugo do processo</h2><div class="rate">${fmt(t.scrapRate,2)}<span>%</span></div><div class="quality-pair"><div><span>Refugo apontado</span><b>${fmt(t.scrap,1)}</b></div><div><span>Produção + refugo</span><b>${fmt(t.gross,1)}</b></div></div><div class="quality-pair secondary"><div><span>Sucata posterior</span><b>${fmt(t.postScrap,1)}</b></div><div><span>Saldo após sucata</span><b>${fmt(t.net,1)}</b></div></div></section>`).join(''):empty('Sem produção neste mês para calcular o refugo.')}</div><div class="screen-note">Refugo ÷ (produção + refugo), na mesma unidade. Sucata posterior separada do refugo inicial.</div>`;}
function stops(m){const p=m.monthly;return `<div class="metrics">${metric('Paradas hoje',hours(m.daily.stopHours),`${m.daily.stopCount} registros`,'amber')}${metric('Paradas na semana',hours(m.weekly.stopHours),`${m.weekly.stopCount} registros`,'amber')}${metric('Paradas no mês',hours(p.stopHours),`${p.stopCount} registros`,'amber')}${metric('Setup e troca de racks',hours(p.setupHours),'Incluídos nas paradas do mês','teal')}</div><div class="split">${panel('Principais motivos','Horas no mês',bars(p.reasons))}${panel('Tipos de parada','Horas no mês',bars(p.stopTypes.map(t=>({...t,name:t.name.replaceAll('_',' ')}))))}</div>`;}
function oeeScreen(m){if(!m.oee)return empty('Atualizando calendário e padrões de produção…');const pct=v=>v==null?'—':fmt(v*100,1)+'%';return `<div class="period-line">Eficiência no calendário operacional<span>Segunda a sexta · almoço e jantar descontados</span></div><div class="oee-periods">${Object.values(m.oee).map(p=>`<section class="panel oee-period"><div class="panel-head"><h2>${esc(p.title)}</h2><span>${date(p.from)} a ${date(p.to)}</span></div><div class="oee-value">${pct(p.oee)}</div><div class="oee-status">${esc(p.status)}</div><div class="oee-factors"><div><span>Disponibilidade</span><b>${pct(p.availability)}</b></div><div><span>Desempenho</span><b>${pct(p.performance)}</b></div><div><span>Qualidade*</span><b>${pct(p.quality)}</b></div></div><div class="oee-coverage">Padrões: ${p.covered}/${p.records} apontamentos<br>${p.machines} máquinas com registros · ${hours(p.plannedHours)} planejadas<br>${hours(p.stopHours)} de paradas no calendário</div></section>`).join('')}</div><div class="screen-note">* Qualidade ponderada pelo ciclo ideal de cada produto. Refeições: TB 12:30–13:30 · TC 20:00–21:00. Madrugada pertence ao TC anterior. OEE cobre máquinas com registros, não toda a capacidade instalada. Padrões ausentes ou inconsistentes deixam o OEE pendente.</div>`;}
function priorityField(label,value,classes=''){return `<div class="priority-field ${classes}"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`;}
export function priorityProgress(order){
  const {ordered,reported,unit:orderUnit,reportedPartial,reportedEstimated}=order;
  if(!['PC','KG'].includes(orderUnit)||!Number.isFinite(ordered)||ordered<=0||!Number.isFinite(reported)||reported<0)return null;
  const percent=reported/ordered*100;
  return Number.isFinite(percent)?{percent,bar:Math.min(100,percent),uncertain:Boolean(reportedPartial||reportedEstimated)}:null;
}
function showPriorityProgress(order){
  const progress=priorityProgress(order);
  if(!progress)return '<strong class="priority-progress-value">—</strong><small>Sem cálculo</small>';
  const tone=progress.uncertain?'estimate':progress.percent>=100?'complete':progress.percent>0?'active':'empty-progress';
  return `<div class="priority-progress ${tone}"><strong class="priority-progress-value">${fmt(progress.percent,1)}%${progress.uncertain?'*':''}</strong><div class="priority-progress-track" aria-hidden="true"><i style="width:${progress.bar}%"></i></div></div>`;
}
function priorities(m,page){
  const size=5,orders=m.backlog.next.slice(page*size,page*size+size),mm=x=>x==null?'—':fmt(x);
  const latest=m.backlog.latestActivity;
  const isLatest=order=>Boolean(latest&&latest.id===order.id);
  const amount=(n,u,partial=false)=>`<strong>${fmt(n,1)}${partial?'*':''}</strong><small>${unit(u)}</small>`;
  const table=`<table class="priority-table"><colgroup>${[19,11,9,9,9,11,11,12,9].map(w=>`<col style="width:${w}%">`).join('')}</colgroup><thead><tr>
    <th>Cliente</th><th>Pedido / item</th><th>Ferramenta</th><th>Comp.<br>longo</th><th>Comp.<br>acabado</th>
    <th class="priority-ordered">Qtd.<br>pedida</th><th class="priority-reported">Qtd.<br>apontada</th><th class="priority-fulfillment">% de<br>atendimento</th><th>Entrega<br>prevista</th>
    </tr></thead><tbody>${orders.map(o=>{
      const active=isLatest(o);
      return `<tr${active?' class="priority-current"':''}><td class="priority-client">${esc(o.client)}</td><td class="priority-number">${esc(o.order)}${active?`<small class="priority-current-tag">Último apontado</small>`:''}</td><td>${esc(o.tool)}</td>
      <td><strong>${mm(o.longLength)}</strong><small>mm</small></td><td><strong>${mm(o.finishedLength)}</strong><small>mm</small></td>
      <td class="priority-ordered">${amount(o.ordered,o.unit)}</td><td class="priority-reported">${amount(o.reported,o.unit,o.reportedPartial||o.reportedEstimated)}</td>
      <td class="priority-fulfillment">${showPriorityProgress(o)}</td><td class="priority-date ${o.due&&o.due<m.dates.today?'late':''}">${date(o.due)}</td></tr>`;
    }).join('')}</tbody></table>`;
  const message=m.backlog.priorityMode==='manual'
    ? m.backlog.prioritySelectedCount>0?'Os pedidos selecionados não têm prioridade ativa na carteira atual. Revise a seleção na Central.':'Selecione os pedidos prioritários na Central.'
    : 'Nenhuma prioridade com data prevista e saldo a produzir.';
  return `<div class="period-line">Prioridades · ${m.backlog.prioritySort==='manual'?'sequência definida na Central':'data prevista e pedido'}<span>Página ${page+1}/${Math.max(1,Math.ceil(m.backlog.next.length/size))} · ${m.backlog.next.length} prioridades</span></div><section class="priority-board">${orders.length?table:empty(message)}</section><div class="screen-note priority-board-note">Atendimento: apontado ÷ pedido. ${orders.some(o=>o.reportedPartial||o.reportedEstimated)?'* Valor parcial ou estimado. ':''}Entrega: faturamento previsto. Carteira: ${esc(stamp(m.lastOrderImport))}.${orders.some(isLatest)?` <b class="priority-current-note">Último apontado: ${esc(stamp(latest.at))}.</b>`:''}</div>`;
}

function readableScreens(m){return SCREENS.flatMap(base=>{let pages=[];
 if(['diaria','semanal','mensal'].includes(base.id))pages=[{view:'production',section:'summary'},{view:'production',section:'trends',title:base.title+' · evolução'}];
 else if(base.id==='turnos')pages=[{view:'shifts'},{view:'operators',title:'Usinagem · operadores'}];
 else if(base.id==='maquinas')pages=Array.from({length:Math.max(1,Math.ceil(m.monthly.machines.length/3))},(_,page)=>({view:'machines',page}));
 else if(base.id==='carteira')pages=Array.from({length:Math.max(1,Math.ceil(m.backlog.next.length/5))},(_,page)=>({view:'priorities',page}));
 else if(base.id==='qualidade')pages=Array.from({length:Math.max(1,m.monthly.units.length)},(_,page)=>({view:'quality',page}));
 else if(base.id==='oee')pages=Object.keys(m.oee||{}).map(period=>({view:'oee',period,title:'OEE · '+m.oee[period].title}));
 else pages=[{view:'legacy'}];
 return pages.map((page,index)=>({...base,...page,baseId:base.id,id:index?`${base.id}-${index+1}`:base.id,page:page.page??index}));
 });}
function readableBody(m,s){
 if(s.view==='production')return production(m,s.baseId,s.section);
 if(s.view==='machines')return machines(m,s.page);
 if(s.view==='priorities')return priorities(m,s.page);
 if(s.view==='quality')return quality(m,s.page);
 if(s.view==='oee')return oeeScreen({...m,oee:{[s.period]:m.oee[s.period]}});
 if(s.view==='shifts'||s.view==='operators')return `<div class="readable-${s.view}">${shiftScreen(m)}</div>`;
 return s.baseId==='paradas'?stops(m):priorities(m,0);
}
export function renderScreen(m,id){
  const list=screensFor(m),index=Math.max(0,list.findIndex(s=>s.id===id)),s=list[index];
  const body=s.view?readableBody(m,s):['diaria','semanal','mensal'].includes(s.id)?production(m,s.id):s.id.startsWith('maquinas')?machines(m,s.page):s.id==='turnos'?shiftScreen(m):s.id==='qualidade'?quality(m):s.id==='paradas'?stops(m):s.id==='oee'?oeeScreen(m):priorities(m,s.page);
  return `<div class="tv-screen ${m.readingMode==='readable'?'readable-screen':''}" data-screen="${s.id}"><header><div><div class="brand"><i></i> TECNOPERFIL <span>/ USINAGEM</span></div><h1>${s.title}</h1></div><div class="header-right"><strong>${new Date(m.asOf).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'long',year:'numeric'})}</strong><small>Consulta ${esc(stamp(m.asOf))}</small></div></header><main>${body}</main><footer><div class="footer-left"><span class="countdown-slot"><span>Troca em</span><strong data-countdown>00:25</strong></span><span>Último apontamento: ${esc(stamp(m.lastProduction))}</span></div><span class="screen-position">${list.map((x,i)=>`<i class="${i===index?'selected':''}"></i>`).join('')}<b>${index+1} / ${list.length}</b></span></footer></div>`;
}
