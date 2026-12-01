import fs from 'node:fs/promises';
import sharp from 'sharp';
const root='roku/images/ppr';
const shapes={capsule:{width:134,height:632,body:'<rect width="134" height="632" rx="67" fill="white"/>'},circle:{width:160,height:160,body:'<circle cx="80" cy="80" r="80" fill="white"/>'},card:{width:640,height:796,body:'<rect x="1" y="1" width="638" height="794" rx="28" fill="white" stroke="#dbe5f1" stroke-width="2"/>'}};
await fs.mkdir(root,{recursive:true});
for(const [name,{width,height,body}] of Object.entries(shapes)){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`;
 await fs.writeFile(`${root}/${name}.svg`,svg);
 await sharp(Buffer.from(svg)).png().toFile(`${root}/${name}.png`);
}
console.log('PPR: 3 local curved assets generated.');
