// Synthetic phase switch against the real browser player, without changing production settings.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://localhost:8788',snapshot=await fetch(base+'/api/dashboard').then(r=>r.json());
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});let calls=0;
 await page.route('**/api/dashboard',r=>{calls++;return r.fulfill({json:{...snapshot,error:null,settings:{...snapshot.settings,transitionEffect:'slide-left'},playlist:[{screenId:calls===1?'diaria':'mensal',duration:12}],banners:[],viewGroup:{token:calls===1?'test-focus':'test-others'}}});});
 await page.goto(base);await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 assert.equal(await page.locator('.tv-screen').getAttribute('data-screen'),'diaria');
 await page.waitForTimeout(6500);assert.ok(calls>=2);assert.equal(await page.locator('.tv-screen').getAttribute('data-screen'),'diaria');
 await page.waitForFunction(()=>document.documentElement.dataset.screen==='mensal',{},{timeout:8000});
 const seconds=await page.locator('.tv-screen:last-child [data-countdown]').innerText();assert.match(seconds,/00:1[12]/);
 assert.equal(await page.locator('button,input,select').count(),0);
 const empty=await browser.newPage({viewport:{width:1920,height:1080}});let emptyCalls=0;const errors=[];empty.on('pageerror',e=>errors.push(e.message));
 await empty.route('**/api/dashboard',r=>{emptyCalls++;return r.fulfill({json:{...snapshot,error:null,playlist:emptyCalls===1?[{screenId:'diaria',duration:7}]:[],banners:[],viewGroup:{token:emptyCalls===1?'before-empty':'empty'}}});});
 await empty.goto(base);await empty.waitForFunction(()=>document.documentElement.dataset.ready==='true');await empty.getByText('Nenhuma tela habilitada na programação.').waitFor({timeout:11000});assert.deepEqual(errors,[]);
 console.log(JSON.stringify({synthetic:true,phaseDetectedDuringSlide:true,previousSlideCompleted:true,newSlideDuration:seconds,controls:0}));
}finally{await browser.close();}
