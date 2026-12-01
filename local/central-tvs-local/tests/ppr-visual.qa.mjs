// Explicit visual QA command: node tests/ppr-visual.qa.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { launchBrowser } from '../server/browser.mjs';
import { buildPprImageSlides, buildPprSlideHtml, preparePprPage } from '../server/ppr-images.mjs';
const output=path.resolve('artifacts/ppr-qa'); await fs.mkdir(output,{recursive:true});
const base={enabled:true,title:'Acompanhamento do PPR',referencePeriod:'2026/2027',updatedAt:'2026-11-06T16:00:00Z'};
const standard={id:'production',name:'Produtividade (Ligas Normais)',description:'Ligas 6060, 6063 e 6101',unit:'kg/h',operationalValue:'1.352',referenceDate:'2026-11-01',performanceBands:[{percent:150,label:'1.360 ou mais'},{percent:125,label:'1.340 a 1.359'},{percent:100,label:'1.310 a 1.339'},{percent:75,label:'1.290 a 1.309'},{percent:50,label:'1.270 a 1.289'},{percent:0,label:'1.269 ou menos'}]};
const cases=[
 ['zero',{...standard,result:0}],['meta-100',{...standard,result:100}],['max-150',{...standard,result:150}],
 ['returns-max-120',{...standard,evaluationProfile:'returns',result:120}],['audit-max-100',{...standard,evaluationProfile:'audit-score',result:100}],
 ['missing',{...standard,result:null}],['decimal-ptbr',{...standard,result:'125,50'}],
 ['long-title',{...standard,result:125,name:'Produtividade e qualidade das ligas especiais nas prensas da unidade industrial — acompanhamento mensal detalhado',description:'Produção conforme o planejamento de cada equipe, considerando as ligas e os processos especiais da unidade.',performanceBands:standard.performanceBands.map(b=>({...b,label:'Faixa de referência operacional para avaliação do desempenho da produção'}))}],
 ['dark',{...standard,result:125},'dark']
];
const browser=await launchBrowser({headless:true});const context=await browser.newContext({viewport:{width:1920,height:1080},locale:'pt-BR'});const checks=[];
try{
 for(const [name,indicator,theme='light']of cases){
  const ppr={...base,theme,indicators:[indicator],showSummary:false};const slide=buildPprImageSlides(ppr)[0];const page=await context.newPage();await page.setContent(buildPprSlideHtml(ppr,slide));await preparePprPage(page);
  const overflow=await page.evaluate(()=>[...document.querySelectorAll('header h1,.result-card h2,.result-card .description,.values strong,.tick small,.indicator-head strong')].filter(n=>n.scrollHeight>n.clientHeight+2||n.scrollWidth>n.clientWidth+2).map(n=>({class:n.className,text:n.textContent,scroll:n.scrollHeight,height:n.clientHeight})));
  const overlap=await page.evaluate(()=>{const footer=document.querySelector('footer')?.getBoundingClientRect(),status=document.querySelector('.status')?.getBoundingClientRect();return footer&&status&&status.bottom>footer.top;});
  const file=path.join(output,name+'.png');await page.screenshot({path:file});await page.close();const meta=await sharp(file).metadata();assert.equal(meta.width,1920);assert.equal(meta.height,1080);assert.equal(overlap,false,name+' footer overlap');assert.deepEqual(overflow,[],name+' clipped text');checks.push({name,file,ok:true});
 }
 const ppr={...base,indicators:Array.from({length:14},(_,i)=>({...standard,id:'i'+i,name:'Indicador '+(i+1),result:i===13?null:100+i}))};const slides=buildPprImageSlides(ppr).filter(s=>s.kind==='summary');
 for(const slide of slides){const page=await context.newPage();await page.setContent(buildPprSlideHtml(ppr,slide));await preparePprPage(page);const file=path.join(output,'summary-'+slide.page+'.png');await page.screenshot({path:file});await page.close();checks.push({name:'summary-'+slide.page,file,ok:true});}
 await fs.writeFile(path.join(output,'manifest.json'),JSON.stringify({generatedAt:new Date().toISOString(),checks},null,2));
 await fs.writeFile(path.join(output,'index.html'),'<!doctype html><meta charset="utf-8"><title>PPR visual QA</title><style>body{font:20px Arial;background:#172033;color:white}img{width:800px;max-width:100%;display:block;margin:12px 0 32px}</style>'+checks.map(c=>`<h2>${c.name}</h2><img src="${path.basename(c.file)}">`).join(''));
 console.log(JSON.stringify({screens:checks.length,output,allPassed:true}));
}finally{await context.close();await browser.close();}
