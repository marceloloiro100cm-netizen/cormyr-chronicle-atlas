// Turns export-map.ts into a classic <script> body for the Chromium smoke:
// types are stripped and every top-level `export` keyword is removed, so new
// exports (functions, consts) can never make the injected script fail to parse.
import {readFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';

export function toClassicScript(tsSource){
 return stripTypeScriptTypes(tsSource,{mode:'strip'}).replace(/^export\s+(?=(async\s+)?(function|const|let|class)\b)/gm,'');
}

export async function exportMapClassicScript(){
 const ts=await readFile(new URL('../../src/lib/relations/export-map.ts',import.meta.url),'utf8');
 return toClassicScript(ts)+'\nwindow.capture=serializeDiplomaticSnapshot; window.letter=serializeDiplomaticMap;';
}
