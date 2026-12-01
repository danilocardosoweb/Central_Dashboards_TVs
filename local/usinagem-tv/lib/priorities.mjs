export function applyPriorities(model,settings){
 const candidates=model.backlog.candidates||model.backlog.next;
 const byId=new Map(candidates.map(o=>[o.id,o]));
 const manual=settings.priorityMode==='manual';
 const next=manual?(settings.priorityOrder||[]).map(id=>byId.get(id)).filter(Boolean):candidates.filter(o=>/^\d{4}-\d{2}-\d{2}$/.test(o.due||'')).toSorted((a,b)=>a.due.localeCompare(b.due)).slice(0,6);
 return {...model,backlog:{...model.backlog,candidates,next,priorityMode:manual?'manual':'auto'}};
}
