import {renderScreen,screensFor,esc} from '/view.mjs';
const params=new URLSearchParams(location.search),capture=params.get('capture')==='1';
const stage=document.querySelector('#stage'),preview=document.querySelector('#preview'),notice=document.querySelector('#connection-notice');
let selected=params.get('screen')||'diaria',model=null,screens=[],program=null,banners=[],settings={},signature='',slideSeconds=25,deadline=0,viewGroupToken='',pendingGroup=null,loading=false,animating=false,deferredRender=false;
const key=i=>i.screenId||i.id;
const current=()=>screens.find(i=>key(i)===selected);
const duration=()=>Number(current()?.duration)||slideSeconds;
function frame(item){
  if(!item||!item.kind||item.kind==='indicator')return renderScreen(model,item?.screenId||selected);
  const content=item.kind==='video'?`<video autoplay muted playsinline src="${esc(item.imageUrl)}"></video>`:item.imageUrl?`<img src="${esc(item.imageUrl)}" alt="${esc(item.title)}">`:`<div class="message-slide"><h1>${esc(item.title)}</h1><p>${esc(item.body)}</p></div>`;
  return `<div class="tv-screen media-screen">${content}<span class="countdown-slot media-clock"><span>Troca em</span><strong data-countdown>00:25</strong></span></div>`;
}
document.body.className=capture?'capture':'player';
function scale(){const ratio=capture?1:Math.min(innerWidth/1920,innerHeight/1080);preview.style.width=`${1920*ratio}px`;preview.style.height=`${1080*ratio}px`;stage.style.transform=`scale(${ratio})`;}
function countdown(){const clock=stage.querySelector('.tv-screen:last-child [data-countdown]');if(!clock||capture)return;const seconds=Math.max(0,Math.ceil((deadline-performance.now())/1000));clock.textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
function render(animate=false){if(!model)return;if(animating){deferredRender=true;return;}screens=program??screensFor(model);if(!screens.length){stage.innerHTML='<div class="loading-state">Nenhuma tela habilitada na programação.</div>';return;}if(!screens.some(s=>key(s)===selected)){selected=screens.length?key(screens[0]):'';deadline=performance.now()+duration()*1000;}
  const old=stage.querySelector('.tv-screen'),html=frame(current()),ms=Number(settings.transitionDuration)||600;
  stage.dataset.effect=settings.transitionEffect||'slide-left';stage.style.setProperty('--transition-ms',`${ms}ms`);
  if(animate&&old&&!capture&&settings.transitionEffect!=='none'){animating=true;old.classList.add('slide-out');stage.insertAdjacentHTML('beforeend',html);const incoming=stage.lastElementChild;incoming.classList.add('slide-in');setTimeout(()=>{old.remove();incoming.classList.remove('slide-in');animating=false;if(deferredRender){deferredRender=false;render();}},ms+50);}
  else stage.innerHTML=html;
  const newest=stage.lastElementChild,index=screens.findIndex(i=>key(i)===selected),position=newest?.querySelector('.screen-position b');if(position)position.textContent=`${index+1} / ${screens.length}`;
  const video=newest?.querySelector('video');if(video){video.addEventListener('loadedmetadata',()=>{if(Number.isFinite(video.duration))deadline=performance.now()+video.duration*1000;});video.addEventListener('ended',next);video.play().catch(()=>{});}
  scale();countdown();document.documentElement.dataset.ready='true';document.documentElement.dataset.screen=selected;
}
function banner(){if(capture)return;const frame=stage.querySelector('.tv-screen:last-child');if(!frame)return;let element=frame.querySelector('.portal-banner');if(!banners.length){element?.remove();return;}const item=banners[Math.floor(performance.now()/15000)%banners.length];if(!element){element=document.createElement('aside');element.className='portal-banner';frame.append(element);}element.innerHTML=`<strong>${esc(item.title)}</strong><span>${esc(item.body)}</span>`;}
function next(){if(!model||!screens.length||animating)return;if(pendingGroup){const result=pendingGroup;pendingGroup=null;selected='';accept(result,false);selected=screens.length?key(screens[0]):'';deadline=performance.now()+duration()*1000;render(true);banner();return;}selected=key(screens[(screens.findIndex(s=>key(s)===selected)+1)%screens.length]);deadline=performance.now()+duration()*1000;render(true);banner();}
function accept(result,paint=true){const first=!model,newSig=JSON.stringify([result.settings,result.playlist,result.banners,result.viewGroup?.token]),changed=result.dashboard.asOf!==model?.asOf||newSig!==signature,previous=duration(),startedAt=deadline-previous*1000;signature=newSig;model=result.dashboard;program=Array.isArray(result.playlist)?result.playlist:null;banners=result.banners||[];settings=result.settings||{};viewGroupToken=result.viewGroup?.token||'';screens=program??screensFor(model);slideSeconds=Number(result.slideSeconds)||25;if(first)deadline=performance.now()+duration()*1000;else if(previous!==duration())deadline=startedAt+duration()*1000;notice.hidden=!result.error;if(paint&&(first||changed))render();if(paint)banner();}
async function load(){if(loading)return;loading=true;try{const response=await fetch('/api/dashboard',{cache:'no-store'});if(!response.ok)throw new Error('Aguardando atualização');const result=await response.json();if(model&&screens.length&&(result.viewGroup?.token||'')!==viewGroupToken&&performance.now()<deadline){pendingGroup=result;return;}pendingGroup=null;accept(result);}catch{if(model)notice.hidden=false;}finally{loading=false;}}
if(capture){window.renderUsinagem=(data,id)=>{model=data;program=null;selected=id;render();};document.documentElement.dataset.captureReady='true';}
else{load();setInterval(()=>{if(model&&performance.now()>=deadline)next();else countdown();},200);setInterval(load,5000);setInterval(banner,1000);}
addEventListener('resize',scale);scale();
