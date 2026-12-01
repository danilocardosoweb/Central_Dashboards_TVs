import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {configuration,ROOT} from '../server.mjs';
import {loadSource} from '../lib/source.mjs';
import {buildDashboard} from '../lib/model.mjs';
import {applyPriorities} from '../lib/priorities.mjs';
import {SCREENS,screensFor} from '../lib/view.mjs';
const config=await configuration(), raw=await loadSource(config), model=applyPriorities(buildDashboard(raw,config),{});
const out=path.join(ROOT,'dados','revisao');await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chrome'});
const report=[];
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  await page.goto(`http://127.0.0.1:${config.port}/?capture=1`,{waitUntil:'networkidle'});
  for(const mode of ['standard','readable']){model.readingMode=mode;for(const screen of screensFor(model)){
    await page.evaluate(({model,id})=>window.renderUsinagem(model,id),{model,id:screen.id});
    const problems=await page.evaluate(()=>[...document.querySelectorAll('main,.hero,.metric,.panel,.priority-board,.priority-table,.quality-card,.priority-card,.priority-field,.period-share,.shift-card,.shift-rates,.oee-period,.bar-row')].filter(el=>el.scrollHeight>el.clientHeight+3||el.scrollWidth>el.clientWidth+3).map(el=>({tag:el.tagName,class:el.className,width:[el.clientWidth,el.scrollWidth],height:[el.clientHeight,el.scrollHeight]})));
    await page.screenshot({path:path.join(out,`${mode}-${screen.id}.png`)});
    report.push({id:mode+'-'+screen.id,problems});}
  }
  // Separate synthetic coverage for conditions not present in today's live data.
  const synthetic=buildDashboard({apontamentos:Array.from({length:12},(_,i)=>({id:`test-${i}`,tipo:'usinagem',maquina:`machine-${i}`,quantidade:1200+i*10,qtd_refugo:3,unidade:i%3===0?'PC':i%3===1?'KG':null,inicio:new Date(Date.now()-3*3600000).toISOString(),fim:new Date(Date.now()-2*3600000).toISOString()})),
    maquinas:Array.from({length:12},(_,i)=>({id:`machine-${i}`,nome:`Máquina sintética ${i+1}`})),paradas:[],pedidos:[],sucata:[]},{dailyTargets:{PC:10000}});
  for(const mode of ['standard','readable']){synthetic.readingMode=mode;for(const screen of screensFor(synthetic)){
    await page.evaluate(({model,id})=>window.renderUsinagem(model,id),{model:synthetic,id:screen.id});
    const problems=await page.evaluate(()=>[...document.querySelectorAll('main,.hero,.metric,.panel,.priority-board,.priority-table,.quality-card,.priority-card,.priority-field,.period-share,.shift-card,.shift-rates,.oee-period,.bar-row,.column')].filter(el=>el.scrollHeight>el.clientHeight+3||el.scrollWidth>el.clientWidth+3).map(el=>({tag:el.tagName,class:el.className,width:[el.clientWidth,el.scrollWidth],height:[el.clientHeight,el.scrollHeight]})));
    report.push({id:`SINTETICO-${mode}-${screen.id}`,problems});}
  }
  await page.setViewportSize({width:1280,height:720});
  await page.goto(`http://127.0.0.1:${config.port}/?screen=diaria`,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.locator('#preview').screenshot({path:path.join(out,'diaria-previa-hd.png')});
  await fs.writeFile(path.join(out,'verificacao.json'),JSON.stringify({at:new Date().toISOString(),sourceCounts:Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,v.length])),sourceIssues:model.sourceIssues,report},null,2));
  console.log(JSON.stringify({counts:Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,v.length])),periods:{day:model.daily.units,week:model.weekly.units,month:model.monthly.units},report},null,2));
  assert.ok(report.every(r=>r.problems.length===0),'Há conteúdo excedendo uma tela.');
}finally{await browser.close();}
