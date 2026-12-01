import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {test} from 'node:test';
import {patchViewGroups} from '../scripts/roku-group-patch.mjs';
test('patch exclusivo do Roku adia grupo até showNextSlide e rejeita fonte incompatível',async()=>{
 const source=(await fs.readFile(new URL('../../central-tvs-local/roku/components/MainScene.brs',import.meta.url),'utf8')).replaceAll('\r\n','\n');
 const result=patchViewGroups(source);assert.ok(result.includes('m.pendingViewGroupSlides = m.slides'));assert.match(result,/sub showNextSlide\(\)\s+if m.pendingViewGroupSlides <> invalid/);assert.ok(result.includes('m.slides = groupOldSlides'));assert.throws(()=>patchViewGroups('incompatível'));
});
