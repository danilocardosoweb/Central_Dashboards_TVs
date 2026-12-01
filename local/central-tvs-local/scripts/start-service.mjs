import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const config=JSON.parse(fs.readFileSync(path.join(root,'config.json'),'utf8'));
const port=Number(config.porta)||8787;
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Porta inválida.');
let running=false;
try{const r=await fetch(`http://127.0.0.1:${port}/api/diagnostics`,{signal:AbortSignal.timeout(2000)});running=r.ok;}catch{}
if(!running){
 fs.mkdirSync(path.join(root,'logs'),{recursive:true});
 const out=fs.openSync(path.join(root,'logs','central-servico.log'),'a'),err=fs.openSync(path.join(root,'logs','central-erros.log'),'a');
 const child=spawn(process.execPath,[path.join(root,'server','index.mjs')],{cwd:root,detached:true,windowsHide:true,stdio:['ignore',out,err]});
 child.unref();fs.closeSync(out);fs.closeSync(err);
 for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,250));try{const r=await fetch(`http://127.0.0.1:${port}/api/diagnostics`);if(r.ok){running=true;break;}}catch{}}
}
if(!running)throw new Error('A Central não iniciou. Consulte logs/central-erros.log.');
console.log(`Central disponível: http://localhost:${port}/`);
if(process.argv.includes('--open')){const opener=spawn('rundll32.exe',['url.dll,FileProtocolHandler',`http://localhost:${port}/`],{detached:true,windowsHide:true,stdio:'ignore'});opener.unref();}
