import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import fs from 'node:fs/promises';
const root = new URL('../roku/images/ppr/', import.meta.url);

test('termômetro local: bulbo realmente circular e tubo com cantos transparentes', async()=>{
 for(const name of ['circle','capsule']){
  const {data,info}=await sharp(new URL(`${name}.png`,root).pathname.replace(/^\/(.:\/)/,'$1')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const alpha=(x,y)=>data[(y*info.width+x)*info.channels+3];
  assert.equal(alpha(0,0),0,`${name}: canto superior deve ser transparente`);
  assert.equal(alpha(info.width-1,info.height-1),0,`${name}: canto inferior deve ser transparente`);
  assert.equal(alpha(Math.floor(info.width/2),Math.floor(info.height/2)),255);
 }
});

test('termômetro local: todos os assets de contingência estão dentro do pacote', async()=>{
 const xml=await fs.readFile(new URL('../roku/components/MainScene.xml',import.meta.url),'utf8');
 const references=[...xml.matchAll(/uri="pkg:\/images\/ppr\/([^\"]+)"/g)];
 assert.ok(references.length>=6);
 for(const [,name] of references){const meta=await sharp(new URL(name,root).pathname.replace(/^\/(.:\/)/,'$1')).metadata();assert.ok(meta.width>0 && meta.height>0);}
});
