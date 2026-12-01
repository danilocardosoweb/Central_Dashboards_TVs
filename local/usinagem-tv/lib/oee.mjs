import {addDays,calendar,midnight,mergeIntervals,shiftOf,clean,numeric,productDimensions} from './model.mjs';
const key=x=>clean(x).toUpperCase().replace(/[^A-Z0-9]/g,'');
const hours=ranges=>mergeIntervals(ranges).reduce((n,[a,b])=>n+(b-a)/3600000,0);
const intersect=(ranges,windows)=>ranges.flatMap(([a,b])=>windows.map(([c,d])=>[Math.max(a,c),Math.min(b,d)]));
export function plannedWindows(from,to,now){
 const result=[];
 for(let day=from;day<to;day=addDays(day,1)){
  if([0,6].includes(new Date(day+'T12:00Z').getUTCDay()))continue;
  const base=midnight(day);
  // Exact shift endpoints; the overnight shift belongs to its starting weekday.
  for(const [a,b] of [[390,750],[810,970],[971,1200],[1260,1520]]){
   const start=base+a*60000,end=Math.min(base+b*60000,+now);if(end>start)result.push([start,end]);
  }
 }
 return result;
}
export function idealRate(row,tools=[],instructions=[]){
 const dims=productDimensions(row),product=key(row.produto),tool=key(dims.tool);
 const rates=list=>{const values=[...new Set(list.map(x=>numeric(x)).filter(x=>x>0))];return values.length===1?values[0]:null;};
 const it=instructions.filter(i=>i.ativo!==false&&key(i.codigo_item)===product&&product);
 if(it.length)return rates(it.map(i=>i.produtividade_padrao_pcs_hora));
 const active=tools.filter(t=>t.ativo!==false),exact=active.filter(t=>product&&key(t.codigo)===product);
 if(exact.length)return rates(exact.map(t=>t.teorico_produtividade_pcs_hora));
 const same=active.filter(t=>tool&&key(t.ferramenta)===tool&&dims.lengthMm>0&&numeric(t.comprimento_mm)===dims.lengthMm);
 return rates(same.map(t=>t.teorico_produtividade_pcs_hora));
}
export function oeePeriods(rows,stops,quality,raw,now){
 const operationalDay=shiftOf(now).day,dates=calendar(new Date(midnight(operationalDay)+12*3600000));
 const periods=[['daily','Hoje',dates.today],['weekly','Semana',dates.week],['monthly','Mês',dates.month]];
 return Object.fromEntries(periods.map(([id,title,from])=>{
  const to=addDays(operationalDay,1),windows=plannedWindows(from,to,now);
  const scope=rows.filter(r=>{const s=shiftOf(r.inicio);return s.id&&s.day>=from&&s.day<to&&windows.some(([a,b])=>Date.parse(r.inicio)>=a&&Date.parse(r.inicio)<b||Date.parse(r.inicio)<b&&Date.parse(r.fim)>a);});
  const localStops=stops.filter(s=>windows.some(([a,b])=>Date.parse(s.inicio)<b&&(!s.fim||Date.parse(s.fim)>a)));
  // Do not infer nine independent scheduled machines from duplicate/legacy registry entries.
  const machines=[...new Set([...scope,...localStops].map(r=>r.machineKey))];
  const planned=hours(windows)*machines.length;
  const stopped=machines.reduce((sum,machine)=>sum+hours(intersect(localStops.filter(s=>s.machineKey===machine).map(s=>[Date.parse(s.inicio),s.fim?Date.parse(s.fim):+now]),windows)),0);
  const runtime=Math.max(0,planned-stopped);
  let idealTotal=0,idealGood=0,covered=0,invalid=0;const missing=new Set();
  for(const r of scope){
   const post=quality.get(r.id)||0,rate=idealRate(r,raw.ferramentas||[],raw.instrucoes||[]);
   if(r.unit!=='PC'||!r.validInterval||post>r.good||!windows.some(([a,b])=>Date.parse(r.inicio)>=a&&Date.parse(r.inicio)<b)){invalid++;continue;}
   if(!rate){missing.add(clean(r.produto)||'Produto não informado');continue;}
   covered++;idealTotal+=(r.good+r.scrap)/rate;idealGood+=(r.good-post)/rate;
  }
  const complete=covered===scope.length&&invalid===0;
  const availability=planned>0?runtime/planned:null;
  const rawPerformance=runtime>0&&complete?idealTotal/runtime:null;
  const inconsistent=rawPerformance!==null&&rawPerformance>1+1e-8;
  const performance=inconsistent?null:rawPerformance;
  // Time-weight quality by each product's ideal cycle so a changing product mix
  // preserves OEE = sum(ideal good time) / planned machine time.
  const qualityRate=complete&&idealTotal>0?idealGood/idealTotal:null;
  const oee=planned>0&&complete&&!inconsistent?idealGood/planned:null;
  return [id,{title,from,to:operationalDay,plannedHours:planned,stopHours:stopped,runHours:runtime,machines:machines.length,records:scope.length,covered,invalid,missingProducts:[...missing],availability,performance,quality:qualityRate,oee,rawPerformance,
   status:!planned?'Sem calendário decorrido / máquinas com registros':inconsistent?'Revisar padrão: desempenho acima de 100%':invalid?'Unidade, intervalo ou sucata inconsistente':missing.size?'Faltam padrões de produtividade':'Calculado',
   methodology:'Calendário operacional · seg–sex · TB 06:30–16:10 e TC 16:11–01:20 · refeições excluídas. Máquinas com registros; qualidade ponderada pelo ciclo. Apontamentos atribuídos pelo início.'}];
 }));
}
