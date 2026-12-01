import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
let config=JSON.parse(fs.readFileSync(path.join(root,'config.json'),'utf8'));
try{config={...config,...JSON.parse(fs.readFileSync(path.join(root,'config.local.json'),'utf8'))};}catch(e){if(e.code!=='ENOENT')throw e;}
const port=Number(config.port);if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Porta inválida.');
const url=`http://localhost:${port}/`;
async function running(){
  let response;try{response=await fetch(`${url}api/health`,{signal:AbortSignal.timeout(1500)});}catch{return false;}
  const result=await response.json();if(result.service!=='usinagem-tv')throw new Error('A porta está em uso por outro aplicativo.');return true;
}
if(!await running()){
  if(!fs.existsSync(path.join(root,'node_modules','playwright')))throw new Error('Dependências ausentes. Execute npm ci nesta pasta.');
  fs.mkdirSync(path.join(root,'logs'),{recursive:true});
  const out=fs.openSync(path.join(root,'logs','servico.log'),'a'),err=fs.openSync(path.join(root,'logs','erros.log'),'a');
  const child=spawn(process.execPath,[path.join(root,'server.mjs')],{cwd:root,detached:true,windowsHide:true,stdio:['ignore',out,err]});
  let spawnError=null;child.once('error',e=>{spawnError=e;});child.unref();fs.closeSync(out);fs.closeSync(err);
  let ready=false;for(let attempt=0;attempt<30;attempt++){await new Promise(r=>setTimeout(r,250));if(spawnError)throw spawnError;if(await running()){ready=true;break;}}
  if(!ready)throw new Error('O serviço não respondeu. Consulte logs/erros.log.');
}
console.log(`Usinagem disponível: ${url}`);
if(process.argv.includes('--open')){
  const opener=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,detached:true,stdio:'ignore'});opener.on('error',()=>console.log(`Abra ${url} no navegador.`));opener.unref();
}
