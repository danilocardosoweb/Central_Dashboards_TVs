import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
export class CentralContent{
  constructor(dir,origin){this.file=path.join(dir,'conteudos-portal.json');this.origin=origin;this.payload={};this.revision=0;this.error=null;this.lastSync=null;this.timer=null;this.paths=new Map();this.job=null;}
  media(value){
    let u;try{u=new URL(value,'http://127.0.0.1:8787');}catch{return '';}
    if(!['localhost','127.0.0.1','192.168.0.122','192.168.0.159'].includes(u.hostname)||u.port!=='8787'||!/^\/(imagens|avisos)\/[A-Za-z0-9_./-]+$/.test(u.pathname)||u.pathname.includes('..'))return '';
    const id=createHash('sha256').update(u.pathname).digest('hex').slice(0,32);const ext=path.extname(u.pathname).toLowerCase();
    if(!['.png','.jpg','.jpeg','.webp','.gif','.mp4','.webm','.mov'].includes(ext))return '';
    const name=`${id}${ext}`;this.paths.set(name,u.pathname);return `${this.origin}/imagens/central/${name}`;
  }
  async sync(){try{const response=await fetch('http://127.0.0.1:8787/api/state',{signal:AbortSignal.timeout(5000)});if(!response.ok)throw new Error(`Central: HTTP ${response.status}`);const text=await response.text();if(text.length>9*1024*1024)throw new Error('Estado da Central excede o limite.');const row=JSON.parse(text);if(!row.payload)throw new Error('Estado inválido da Central.');this.payload={ppr:row.payload.ppr||null,alerts:row.payload.alerts||[]};this.revision=row.revision;this.lastSync=new Date().toISOString();this.error=null;await fs.writeFile(`${this.file}.tmp`,JSON.stringify({payload:this.payload,revision:this.revision,lastSync:this.lastSync}));await fs.rename(`${this.file}.tmp`,this.file);}catch(e){this.error=e.message;}}
  async start(){try{const cached=JSON.parse(await fs.readFile(this.file,'utf8'));this.payload=cached.payload||{};this.revision=cached.revision||0;this.lastSync=cached.lastSync||null;}catch(e){if(e.code!=='ENOENT')this.error='Cache da Central indisponível.';}await this.sync();this.timer=setInterval(()=>{this.job=this.sync();},15000);}
  async close(){clearInterval(this.timer);if(this.job)await this.job;}
}
