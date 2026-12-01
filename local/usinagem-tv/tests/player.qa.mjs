import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
import {ROOT} from '../server.mjs';
const out=path.join(ROOT,'dados','revisao');await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  await page.goto('http://localhost:8788/',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  assert.equal(await page.locator('button,select,a,input').count(),0,'A exibição não deve ter controles.');
  for(const viewport of [{width:1920,height:1080},{width:1280,height:720}]){
    await page.setViewportSize(viewport);
    await page.waitForFunction(()=>{const b=document.querySelector('#preview').getBoundingClientRect();return b.width<=innerWidth+1&&b.height<=innerHeight+1;},{},{timeout:3000});
    const bounds=await page.evaluate(()=>({w:innerWidth,h:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,frame:document.querySelector('#preview').getBoundingClientRect().toJSON()}));
    assert.ok(bounds.scrollW<=bounds.w&&bounds.scrollH<=bounds.h,'Há rolagem externa.');assert.ok(bounds.frame.width<=bounds.w+1&&bounds.frame.height<=bounds.h+1,'Imagem excede a TV.');
  }
  await page.setViewportSize({width:1920,height:1080});
  await page.screenshot({path:path.join(out,'player-claro-contador.png')});
  const before=await page.locator('[data-countdown]').textContent();
  await page.waitForTimeout(1200);
  const after=await page.locator('[data-countdown]').textContent();assert.notEqual(before,after,'Contador não está funcionando.');
  await page.locator('.slide-in').waitFor({state:'attached',timeout:28000});
  const transition=await page.evaluate(()=>({name:getComputedStyle(document.querySelector('.slide-in')).animationName,out:getComputedStyle(document.querySelector('.slide-out')).animationName,screen:document.documentElement.dataset.screen}));
  assert.equal(transition.name,'enter-from-right');assert.equal(transition.out,'exit-to-left');assert.equal(transition.screen,'semanal');
  await page.locator('.slide-in').waitFor({state:'detached',timeout:2000});assert.equal(await page.locator('.tv-screen').count(),1);
  console.log(JSON.stringify({controls:0,scrollbars:0,countdown:[before,after],automaticTransition:transition},null,2));
  await fs.writeFile(path.join(out,'player-verificacao.json'),JSON.stringify({at:new Date().toISOString(),before,after,transition},null,2));
}finally{await browser.close();}
