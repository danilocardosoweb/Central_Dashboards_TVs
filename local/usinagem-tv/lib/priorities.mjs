export function comparePriorityOrders(a,b){const due=o=>/^\d{4}-\d{2}-\d{2}$/.test(o.due||'')?o.due:'9999-99-99';return due(a).localeCompare(due(b))||String(a.order||'').localeCompare(String(b.order||''),'pt-BR',{numeric:true})||String(a.id||'').localeCompare(String(b.id||''));}
export const isAutomaticallyFulfilled=o=>['PC','KG'].includes(o.unit)&&Number.isFinite(o.ordered)&&o.ordered>0&&Number.isFinite(o.reported)&&o.reported>=o.ordered&&o.reportedPartial===false&&o.reportedEstimated===false;
export function applyPriorities(model,settings){
 const candidates=(model.backlog.candidates||model.backlog.next).map(o=>({...o,autoFulfilled:isAutomaticallyFulfilled(o)}));
 const done=new Set(settings.priorityDone||[]),available=candidates.filter(o=>!done.has(o.id)&&!o.autoFulfilled);
 const byId=new Map(available.map(o=>[o.id,o]));
 const manual=settings.priorityMode==='manual';
 const selected=manual?(settings.priorityOrder||[]).map(id=>byId.get(id)).filter(Boolean):available.filter(o=>/^\d{4}-\d{2}-\d{2}$/.test(o.due||'')).toSorted(comparePriorityOrders).slice(0,6);
 const prioritySort=manual&&settings.prioritySort==='manual'?'manual':'due-order',next=prioritySort==='manual'?selected:selected.toSorted(comparePriorityOrders);
 return {...model,backlog:{...model.backlog,candidates,next,prioritySort,priorityMode:manual?'manual':'auto',prioritySelectedCount:manual?(settings.priorityOrder||[]).length:0}};
}
