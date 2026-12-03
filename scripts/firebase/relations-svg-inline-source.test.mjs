import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {toClassicScript,exportMapClassicScript} from './relations-svg-inline-source.mjs';

test('the real export-map.ts becomes a parseable classic script exposing both serializers',async()=>{
 const script=await exportMapClassicScript();
 assert.doesNotThrow(()=>new vm.Script(script));
 assert.doesNotMatch(script,/^export\s/m);
 assert.match(script,/window\.capture=serializeDiplomaticSnapshot/);
 assert.match(script,/window\.letter=serializeDiplomaticMap/);
});

test('every kind of top-level export is removed, not only async functions',()=>{
 const out=toClassicScript('export const A:number=1;\nexport async function f(){}\nexport function g(){}\nexport let b=2;\nconst exported=3;');
 assert.doesNotThrow(()=>new vm.Script(out));
 assert.doesNotMatch(out,/^export\s/m);
 assert.match(out,/const exported=3/);
});
