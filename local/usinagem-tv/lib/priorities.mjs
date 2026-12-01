export const isAutomaticallyFulfilled=o=>['PC','KG'].includes(o.unit)&&Number.isFinite(o.ordered)&&o.ordered>0&&Number.isFinite(o.reported)&&o.reported>=o.ordered&&o.reportedPartial===false&&o.reportedEstimated===false;
export function applyPriorities(model,settings){
 const candidates=(model.backlog.candidates||model.backlog.next).map(o=>({...o,autoFulfilled:isAutomaticallyFulfilled(o)}));
 const done=new Set(settings.priorityDone||[]),available=candidates.filter(o=>!done.has(o.id)&&!o.autoFulfilled);
 const byId=new Map(available.map(o=>[o.id,o]));
 const manual=settings.priorityMode==='manual';
 const next=manual?(settings.priorityOrder||[]).map(id=>byId.get(id)).filter(Boolean):available.filter(o=>/^\d{4}-\d{2}-\d{2}$/.test(o.due||'')).toSorted((a,b)=>a.due.localeCompare(b.due)).slice(0,6);
 return {...model,backlog:{...model.backlog,candidates,next,priorityMode:manual?'manual':'auto'}};
}
