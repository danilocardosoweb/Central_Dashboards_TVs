import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const output=path.resolve('dados/revisao-ux');await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:8787/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof openStationSettings==='function');await page.evaluate(()=>{openStationSettings();showSettingsSection('usinagem');});await page.locator('[data-usi-tab="screens"]').waitFor();
 assert.equal(await page.locator('[data-usi-panel="groups"]').isVisible(),false);assert.equal(await page.locator('[data-pick-id]').count(),0);
 await page.locator('[data-content-family="diaria"] summary').click();assert.equal(await page.locator('[data-screen-enabled="diaria"]').isVisible(),true);
 await page.locator('[data-content-preview="diaria"]').click();await page.locator('[data-content-dialog][open] img').waitFor();await page.waitForFunction(()=>{const i=document.querySelector('[data-content-dialog] img');return i.complete&&i.naturalWidth>0;});await page.locator('[data-preview-close]').click();
 await page.locator('[data-content-search]').fill('prioridades');assert.equal(await page.locator('[data-content-family="diaria"]').isVisible(),false);assert.equal(await page.locator('[data-content-family="carteira"]').isVisible(),true);await page.locator('[data-content-search]').fill('');
 await page.locator('[data-family-toggle="diaria"]').uncheck();assert.equal(await page.locator('[data-screen-enabled="diaria-2"]').isChecked(),false);assert.match(await page.locator('[data-dirty-badge]').innerText(),/pendentes/);await page.locator('[data-family-toggle="diaria"]').check();
 await page.locator('[data-usi-tab="screens"]').focus();await page.locator('[data-usi-tab="screens"]').press('ArrowRight');assert.equal(await page.locator('[data-usi-tab="groups"]').getAttribute('aria-selected'),'true');assert.equal(await page.locator('[data-groups-enabled]').isVisible(),true);await page.locator('[data-group-card="focus"] summary').click();await page.locator('[data-group-search="0"]').fill('diária');assert.ok(await page.locator('[data-group-option="0"]:visible').count()>0);await page.locator('[data-usi-tab="screens"]').click();
 assert.equal(await page.locator('[data-screen-enabled="diaria"]').isChecked(),true);
 await page.locator('[data-content-category="ppr"]').click();assert.equal(await page.locator('[data-include-ppr]').isVisible(),true);await page.locator('[data-content-category="indicators"]').click();
 await page.evaluate(()=>document.querySelector('.config-panel').scrollTop=0);await page.screenshot({path:path.join(output,'usinagem-menu-desktop.png')});
 await page.locator('[data-family-toggle="diaria"]').check();await page.locator('[data-screen-enabled="diaria-2"]').uncheck();assert.equal(await page.locator('[data-family-toggle="diaria"]').evaluate(e=>e.indeterminate),true);await page.locator('[data-family-toggle="diaria"]').check();
 await page.setViewportSize({width:650,height:1000});await page.waitForFunction(()=>{const p=document.querySelector('.config-panel').getBoundingClientRect();return p.left>=-1&&p.width<=innerWidth+1;});assert.equal(await page.locator('#usinagemRoot').evaluate(e=>e.scrollWidth>e.clientWidth+2),false);await page.evaluate(()=>document.querySelector('.config-panel').scrollTop=0);await page.screenshot({path:path.join(output,'usinagem-menu-mobile.png')});
 await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>document.querySelector('.config-panel').getBoundingClientRect().width<=innerWidth+1);assert.equal(await page.locator('#usinagemRoot').evaluate(e=>e.scrollWidth>e.clientWidth+2),false);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({navigation:true,singleContentEditor:true,preview:true,search:true,familySelection:true,draftAcrossTabs:true,mobileOverflow:false,errors}));
}finally{await browser.close();}
